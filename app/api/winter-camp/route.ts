import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { escapeHtml, isValidEmail, sanitizeAttribution } from "@/lib/guidebook";
import { findWinterCode } from "@/lib/discounts";
import {
  ALL_DAYS, CAMPS, GROUPS, TRAINING_11_12, WINTER_CAMP_ID, WINTER_CAMP_NAME, WINTER_ADDRESS, WINTER_CAPACITY, WINTER_LOCATION,
  dayById, daysFromLabels, groupForGrade, isTrainingGrade, labelsFromDays, money, packageById, withPercentOff,
} from "@/lib/winter-camp";

// Registrations live in camp_registrations (camp_id above). The age group comes from the athlete's grade
// so families can't book into the wrong group; each group holds 16 athletes per day. A registration covers
// one or more days, stored as text in dropin_session (e.g. "Dec 21, Dec 22, Dec 23").
// Grades 11/12 book open training instead, priced per day, with their own 16 spots per day.
// A discount code is saved as "Code XXXX" in referred_by (the table has no column of its own for it).

// Every group that has its own per-day spots: the two camp groups plus 11/12 open training.
const SLOTS = [...GROUPS, TRAINING_11_12];

function emptyCounts() {
  const counts: Record<number, Record<string, number>> = {};
  for (const g of SLOTS) {
    counts[g.id] = {};
    for (const d of ALL_DAYS) counts[g.id][d.id] = 0;
  }
  return counts;
}

function getClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
}

type Row = { athlete_name: string; grade: string | null; dropin_session: string | null; parent_email?: string; referred_by?: string | null };

// counts[groupId][dayId] = registered athletes
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadCounts(supabase: any) {
  const { data } = await supabase
    .from("camp_registrations")
    .select("athlete_name, grade, dropin_session, parent_email, referred_by")
    .eq("camp_id", WINTER_CAMP_ID)
    .neq("status", "cancelled");
  const rows: Row[] = data || [];
  const counts = emptyCounts();
  for (const r of rows) {
    const gradeNum = parseInt(String(r.grade || "").replace(/\D/g, ""), 10);
    const g = isTrainingGrade(gradeNum) ? TRAINING_11_12 : groupForGrade(gradeNum);
    if (!g) continue;
    for (const dayId of daysFromLabels(r.dropin_session)) counts[g.id][dayId] += 1;
  }
  return { counts, rows };
}

export async function GET() {
  const supabase = getClient();
  if (!supabase) return NextResponse.json({ capacity: WINTER_CAPACITY, counts: emptyCounts() });
  const { counts } = await loadCounts(supabase);
  return NextResponse.json({ capacity: WINTER_CAPACITY, counts }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Honeypot: real people never see or fill this field.
    if (body.website) return NextResponse.json({ success: true });

    const athleteName = String(body.athleteName || "").trim();
    const parentName = String(body.parentName || "").trim();
    const parentEmail = String(body.parentEmail || "").trim().toLowerCase();
    const parentPhone = String(body.parentPhone || "").trim();
    const school = String(body.school || "").trim();
    const grade = parseInt(String(body.grade || ""), 10);
    const pkg = packageById(String(body.packageId || ""));
    const requested: string[] = Array.isArray(body.days) ? body.days.map((d: unknown) => String(d)) : [];

    if (!athleteName || !parentName || !parentEmail || !parentPhone || !grade) {
      return NextResponse.json(
        { error: "Athlete name, grade, parent name, parent phone, and parent email are required" },
        { status: 400 }
      );
    }
    if (!isValidEmail(parentEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }
    const training = isTrainingGrade(grade);
    const group = training ? TRAINING_11_12 : groupForGrade(grade);
    if (!group) return NextResponse.json({ error: "Registration is for athletes in grades 4–12." }, { status: 400 });
    if (!training && !pkg) return NextResponse.json({ error: "Please choose a registration option" }, { status: 400 });

    // The days are decided from the package, never trusted from the browser.
    let days: string[] = [];
    if (training || !pkg) {
      // Open training: any of the camp days, each one once.
      days = ALL_DAYS.map((d) => d.id).filter((id) => requested.includes(id));
      if (days.length === 0) {
        return NextResponse.json({ error: "Please choose at least one day" }, { status: 400 });
      }
    } else if (pkg.id === "all-access") {
      days = ALL_DAYS.map((d) => d.id);
    } else if (pkg.id === "single-day") {
      if (requested.length !== 1 || !dayById(requested[0])) {
        return NextResponse.json({ error: "Please choose the day you'd like to attend" }, { status: 400 });
      }
      days = [requested[0]];
    } else {
      const camp = CAMPS.find((c) => requested.length > 0 && c.days.some((d) => d.id === requested[0]));
      if (!camp) return NextResponse.json({ error: "Please choose Session 1 or Session 2" }, { status: 400 });
      days = camp.days.map((d) => d.id);
    }
    const dayInfos = days.map((id) => dayById(id)!);

    // The price and any discount are worked out here, never trusted from the browser.
    const rawCode = String(body.discountCode || "").trim();
    const discount = rawCode ? findWinterCode(rawCode) : null;
    if (rawCode && !discount) {
      return NextResponse.json({ error: "That discount code isn't valid. Fix it or clear the box to continue." }, { status: 400 });
    }
    const option = training || !pkg
      ? { id: "open-training", name: TRAINING_11_12.name, price: TRAINING_11_12.price * days.length }
      : { id: pkg.id, name: pkg.name, price: pkg.price };
    const total = discount ? withPercentOff(option.price, discount.percent) : option.price;
    const kind = training ? "Open Training" : "Winter Camp";

    const supabase = getClient();
    if (!supabase) {
      console.log("Mock winter camp registration (Supabase not configured):", body);
      return NextResponse.json({ success: true, mocked: true });
    }

    // Capacity + duplicate checks (checked right before insert; a simultaneous last-spot race is possible but unlikely).
    const { counts, rows } = await loadCounts(supabase);
    const fullDays = dayInfos.filter((d) => counts[group.id][d.id] >= WINTER_CAPACITY);
    if (fullDays.length > 0) {
      return NextResponse.json(
        {
          error: `${group.grades} is full on ${fullDays.map((d) => d.label).join(", ")}. Email info@ltseliteprep.ca to join the waitlist, or choose another day.`,
          code: "DAY_FULL",
        },
        { status: 409 }
      );
    }
    // Sibling code: the same parent must already have a different child registered without it.
    if (discount?.sibling) {
      const hasFirstChild = rows.some(
        (r) =>
          r.parent_email?.toLowerCase() === parentEmail &&
          r.athlete_name.trim().toLowerCase() !== athleteName.toLowerCase() &&
          r.referred_by !== `Code ${discount.code}`
      );
      if (!hasFirstChild) {
        return NextResponse.json(
          { error: `${discount.code} is for a sibling. Register your first child at full price, then use the same parent email for the next one.` },
          { status: 400 }
        );
      }
    }
    const mine = rows.filter(
      (r) => r.parent_email?.toLowerCase() === parentEmail && r.athlete_name.trim().toLowerCase() === athleteName.toLowerCase()
    );
    const overlap = dayInfos.filter((d) => mine.some((r) => daysFromLabels(r.dropin_session).includes(d.id)));
    if (overlap.length > 0) {
      return NextResponse.json(
        {
          error: `${athleteName} is already registered for ${overlap.map((d) => d.label).join(", ")}. Check your email for the confirmation.`,
          code: "ALREADY_REGISTERED",
        },
        { status: 409 }
      );
    }

    const dayText = labelsFromDays(days);
    const { error: dbError } = await supabase.from("camp_registrations").insert({
      athlete_name: athleteName,
      parent_name: parentName,
      parent_email: parentEmail,
      parent_phone: parentPhone,
      school,
      age: null,
      grade: `Grade ${grade}`,
      referred_by: discount ? `Code ${discount.code}` : null,
      camp_id: WINTER_CAMP_ID,
      camp_name: WINTER_CAMP_NAME,
      amount: money(total),
      package_type: `winter-${option.id}`,
      dropin_session: dayText,
      status: "pending_payment",
    });
    if (dbError) {
      console.error("Winter camp DB Error:", dbError);
      return NextResponse.json(
        { error: "Failed to save registration. Please try again or email info@ltseliteprep.ca." },
        { status: 500 }
      );
    }

    await supabase.from("analytics_events").insert({
      event_type: "form_submit",
      page: "/winter-camp",
      label: "winter_camp_registration",
      session_id: typeof body.sessionId === "string" && body.sessionId ? body.sessionId.slice(0, 64) : "server",
      metadata: { ...sanitizeAttribution(body.attribution), package: option.id, group: group.id, code: discount?.code },
    });

    if (process.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import("resend");
        const resend = new Resend(process.env.RESEND_API_KEY);
        const a = escapeHtml(athleteName);
        const p = escapeHtml(parentName);
        const due = `$${total.toFixed(2)}`;
        const title = training ? "Grades 11 &amp; 12 Open Training" : "Winter Performance Camps";
        const discountRow = discount
          ? `<tr><td style="padding:6px 0;color:#666;">Discount</td><td style="padding:6px 0;font-weight:700;">${discount.code} (${discount.percent}% off $${option.price})</td></tr>`
          : "";
        const scheduleRows = dayInfos
          .map(
            (d) =>
              `<tr><td style="padding:4px 0;color:#666;">${escapeHtml(d.long)}</td><td style="padding:4px 0;font-weight:700;">${group.time}</td></tr>`
          )
          .join("");

        await Promise.all([
          resend.emails.send({
            from: "LTS ELITE PREP <info@ltseliteprep.ca>",
            to: parentEmail,
            subject: `Action Required: Complete your ${kind} registration — ${athleteName}`,
            html: `
              <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#000;line-height:1.6;">
                <div style="background:#0a1626;padding:28px 32px;border-radius:16px 16px 0 0;">
                  <p style="color:#f0c66a;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;margin:0 0 8px;">The Next Rep</p>
                  <h1 style="color:#fff;font-size:28px;font-weight:900;margin:0;text-transform:uppercase;letter-spacing:-0.02em;">${title}</h1>
                  <p style="color:rgba(255,255,255,0.6);font-size:12px;margin:6px 0 0;">${escapeHtml(WINTER_LOCATION)} · ${escapeHtml(WINTER_ADDRESS)}</p>
                </div>

                <div style="background:#f9f9f9;padding:28px 32px;">
                  <p>Hi ${p},</p>
                  <p>We&rsquo;ve received your registration for <strong>${a}</strong>. Your spot is held. Please complete the e-transfer payment within <strong>48 hours</strong> to confirm it.</p>

                  <div style="background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:20px;margin:24px 0;">
                    <p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#999;margin:0 0 12px;">Registration Summary</p>
                    <table style="width:100%;border-collapse:collapse;font-size:14px;">
                      <tr><td style="padding:6px 0;color:#666;">Athlete</td><td style="padding:6px 0;font-weight:700;">${a} (Grade ${grade})</td></tr>
                      <tr><td style="padding:6px 0;color:#666;">Option</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(option.name)}</td></tr>
                      <tr><td style="padding:6px 0;color:#666;">Group</td><td style="padding:6px 0;font-weight:700;">${group.grades} · ${group.time}</td></tr>
                      <tr><td style="padding:6px 0;color:#666;">Location</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(WINTER_LOCATION)}, ${escapeHtml(WINTER_ADDRESS)}</td></tr>
                      ${discountRow}
                      <tr><td style="padding:6px 0;color:#666;">Amount Due</td><td style="padding:6px 0;font-size:20px;font-weight:900;">${due}</td></tr>
                    </table>
                    <p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#999;margin:18px 0 6px;">Your days</p>
                    <table style="width:100%;border-collapse:collapse;font-size:14px;">${scheduleRows}</table>
                  </div>

                  <div style="background:#0a1626;border-radius:12px;padding:20px;margin:24px 0;">
                    <p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:rgba(255,255,255,0.45);margin:0 0 12px;">Payment Instructions</p>
                    <p style="color:#fff;margin:6px 0;font-size:14px;"><strong style="color:rgba(255,255,255,0.55);">E-transfer to:</strong> info@ltseliteprep.ca</p>
                    <p style="color:#fff;margin:6px 0;font-size:14px;"><strong style="color:rgba(255,255,255,0.55);">Amount:</strong> ${due}</p>
                    <p style="color:#fff;margin:6px 0;font-size:14px;"><strong style="color:rgba(255,255,255,0.55);">Notes:</strong> ${a} — ${kind}</p>
                  </div>

                  <p style="color:#d93025;font-weight:700;font-size:13px;">Payment must be received within 48 hours to hold your spot. Space is limited to ${WINTER_CAPACITY} athletes ${training ? "" : "per age group, "}per day.</p>

                  <p>Questions? Reply to this email or contact <a href="mailto:info@ltseliteprep.ca">info@ltseliteprep.ca</a></p>
                  <p style="margin-top:32px;font-size:14px;">Develop the skill. Build the athlete.<br/><strong>Paolo Labrador</strong><br/>Founder &amp; Basketball Performance Coach</p>
                </div>

                <div style="background:#f0f0f0;padding:16px 32px;border-radius:0 0 16px 16px;text-align:center;">
                  <p style="font-size:11px;color:#999;margin:0;">The Next Rep: ${title}</p>
                </div>
              </div>
            `,
          }),
          resend.emails.send({
            from: "LTS System <info@ltseliteprep.ca>",
            to: "paolo@ltseliteprep.ca",
            subject: `NEW ${kind.toUpperCase()} REG: ${athleteName} (${group.grades}) · ${option.name}`,
            html: `
              <h2>New ${kind} Registration</h2>
              <table style="border-collapse:collapse;font-size:14px;">
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Athlete</td><td style="padding:6px 0;font-weight:700;">${a}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Grade</td><td style="padding:6px 0;">${grade} (${group.grades}, ${group.time})</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">School</td><td style="padding:6px 0;">${escapeHtml(school) || "-"}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Option</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(option.name)}: ${escapeHtml(dayText)}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Parent</td><td style="padding:6px 0;">${p}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Parent Phone</td><td style="padding:6px 0;">${escapeHtml(parentPhone)}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Parent Email</td><td style="padding:6px 0;">${escapeHtml(parentEmail)}</td></tr>
                <tr><td style="padding:6px 16px 6px 0;color:#666;">Amount</td><td style="padding:6px 0;font-weight:900;">${due}${discount ? ` (${discount.code})` : ""}</td></tr>
              </table>
              <p style="color:#d93025;">Payment pending — awaiting e-transfer.</p>
            `,
          }),
        ]);
      } catch (emailErr) {
        // The registration is saved; don't fail the request just because an email didn't go out.
        console.error("Winter camp email error:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      price: total,
      package: option.name,
      days: dayInfos.map((d) => d.long),
      group: { grades: group.grades, time: group.time },
    });
  } catch (err) {
    console.error("Winter camp API Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
