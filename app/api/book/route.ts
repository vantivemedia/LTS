import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { TRAINING_11_12, isTrainingGrade } from "@/lib/winter-camp";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { claimedHasPass: claimedPass, name, parentName, email, phone, school, grade, program, preferred_date, preferred_time } = body;
    // Winter Sessions (Grades 11 & 12) are drop-in only: no passes, so nobody can claim one.
    const isWinter = program === "winter-sessions";
    const claimedHasPass = isWinter ? false : claimedPass;

    if (!email || !program) {
      return NextResponse.json({ error: "Email and program are required" }, { status: 400 });
    }

    // Pass holders only need to provide email (matched against pass_holders below).
    // Everyone else is booking a paid drop-in and needs the full contact info.
    if (!claimedHasPass && (!name || !parentName || !phone || !school || !grade)) {
      return NextResponse.json(
        { error: "Name, parent name, parent phone, school, and grade are required for drop-in bookings" },
        { status: 400 }
      );
    }

    if (isWinter && !isTrainingGrade(parseInt(String(grade).replace(/\D/g, ""), 10))) {
      return NextResponse.json(
        { error: "Winter Sessions are for Grades 11 and 12. Younger athletes can join the Winter Performance Camps." },
        { status: 400 }
      );
    }

    const displayName = name || "Guest";

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      console.log("Mock booking (Supabase not configured):", body);
      return NextResponse.json({ success: true, mocked: true });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
    );

    // ── Pass check via pass_holders table ────────────────────
    // Passes are scoped per-program — an Academy pass can't cover a PRO or Fall Academy
    // session and vice versa, since each program is priced differently.
    // Exception (carry-forward policy): sessions left over on a Fall Academy Phase 1
    // pass roll into Phase 2, so Phase 2 bookings also draw from "fall-academy" passes —
    // Phase 1 leftovers first, then any Phase 2 pass.
    const passProgram = program === "pro" ? "pro" : program === "fall-academy" ? "fall-academy" : program === "phase-2" ? "phase-2" : "academy";
    const passPrograms = program === "phase-2" ? ["fall-academy", "phase-2"] : [passProgram];
    let isPassHolder = false;

    // Winter Sessions never touch a pass, even if the email holds one for another program.
    const { data: passes } = isWinter
      ? { data: null }
      : await supabase
          .from("pass_holders")
          .select("id, program, sessions_total, sessions_used")
          .eq("email", email.trim().toLowerCase())
          .eq("status", "active")
          .in("program", passPrograms)
          .order("created_at", { ascending: true });

    if (passes && passes.length > 0) {
      // Find first pass with remaining sessions (carried-over Phase 1 passes sort first)
      passes.sort((a, b) => passPrograms.indexOf(a.program) - passPrograms.indexOf(b.program));
      const activePass = passes.find((p) => p.sessions_used < p.sessions_total);
      if (activePass) {
        isPassHolder = true;
        // Increment sessions_used
        await supabase
          .from("pass_holders")
          .update({ sessions_used: activePass.sessions_used + 1 })
          .eq("id", activePass.id);

        // Auto-expire if fully used
        if (activePass.sessions_used + 1 >= activePass.sessions_total) {
          await supabase
            .from("pass_holders")
            .update({ status: "expired" })
            .eq("id", activePass.id);
        }
      }
    }

    // They said they had a pass but none was found for that email/program — don't book
    // a drop-in without the fuller info drop-ins require, send them back to fill it in.
    if (claimedHasPass && !isPassHolder) {
      return NextResponse.json(
        {
          error: "We couldn't find an active pass for that email. Please fill in the rest of your info to book as a drop-in.",
          code: "NO_PASS_FOUND",
        },
        { status: 404 }
      );
    }

    const amount = isPassHolder ? "Pre-paid (Pass)" : program === "pro" ? "$85" : program === "fall-academy" || program === "phase-2" ? "$55" : isWinter ? `$${TRAINING_11_12.price}` : "$70";

    // ── Save booking ──────────────────────────────────────────
    const bookingProgram = program === "pro" ? "pro" : program === "fall-academy" ? "fall-academy" : program === "phase-2" ? "phase-2" : isWinter ? "winter-sessions" : "micro-academy";
    const { error: bookingError } = await supabase.from("bookings").insert({
      name: displayName,
      email,
      phone: phone || null,
      parent_name: parentName || null,
      school: school || null,
      grade: grade || null,
      program: bookingProgram,
      preferred_date: preferred_date || null,
      preferred_time: preferred_time || null,
      message: isPassHolder ? "PASS USAGE" : bookingProgram !== "micro-academy" ? null : "DROP-IN",
    });

    if (bookingError) {
      console.error("Booking insert error:", bookingError);
      return NextResponse.json({ error: "Failed to save booking. Please try again or email info@ltseliteprep.ca." }, { status: 500 });
    }

    await supabase.from("analytics_events").insert({
      event_type: "form_submit",
      page: "/book",
      label: "book_session",
      session_id: "server",
      metadata: { program, isPassHolder },
    });

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ success: true });
    }

    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    const dateLabel = preferred_date
      ? new Date(preferred_date + "T00:00:00").toLocaleDateString("en-US", {
          weekday: "long", month: "long", day: "numeric",
        })
      : "TBD";

    const location = "The Hoop — 11111 Twigg Pl #1061, Richmond, BC";

    const programLabel = program === "pro" ? "LTS PRO" : program === "fall-academy" ? "Fall Academy" : program === "phase-2" ? "Fall Academy Phase 2" : isWinter ? "Winter Sessions" : "Drop-In";

    const userHtml = isPassHolder
      ? `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#000;line-height:1.6;">
          <p>Hi ${displayName},</p>
          <p>Your session has been booked and <strong>1 session has been deducted from your pass</strong>.</p>
          <div style="margin:24px 0;padding:20px;background:#f9f9f9;border-radius:12px;border:1px solid #eee;">
            <p style="margin:6px 0;"><strong>Date:</strong> ${dateLabel}</p>
            <p style="margin:6px 0;"><strong>Time:</strong> ${preferred_time || "TBD"}</p>
            <p style="margin:6px 0;"><strong>Location:</strong> ${location}</p>
          </div>
          <p>See you on the court!</p>
          <p style="margin-top:40px;">Best regards,<br><strong>Paolo</strong><br>LTS ELITE PREP Team</p>
        </div>
      `
      : `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#000;line-height:1.6;">
          <p>Hi ${displayName},</p>
          <p>Thanks for booking a ${programLabel} session with LTS ELITE PREP!</p>
          <p>To secure your spot, please complete the payment via E-transfer within the next 48 hours.</p>
          <div style="margin:24px 0;padding:20px;background:#f9f9f9;border-radius:12px;border:1px solid #eee;">
            <p style="margin:6px 0;"><strong>Date:</strong> ${dateLabel}</p>
            <p style="margin:6px 0;"><strong>Time:</strong> ${preferred_time || "TBD"}</p>
            <p style="margin:6px 0;"><strong>Location:</strong> ${location}</p>
            <p style="margin:16px 0 6px;"><strong>E-transfer to:</strong> info@ltseliteprep.ca</p>
            <p style="margin:6px 0;"><strong>Amount:</strong> ${amount}</p>
            <p style="margin:10px 0;font-size:13px;color:#666;"><em>Include your name in the transfer notes.</em></p>
          </div>
          <p style="color:#d93025;font-weight:bold;">Payment must be received within 48 hours to hold your spot.</p>
          ${isWinter ? "" : `<p>💡 <strong>Want to save?</strong> Purchase a session pass at <a href="https://ltseliteprep.ca/buy-pass">ltseliteprep.ca/buy-pass</a> for better per-session rates.</p>`}
          <p style="margin-top:40px;">Best regards,<br><strong>Paolo</strong><br>LTS ELITE PREP Team</p>
        </div>
      `;

    await Promise.all([
      resend.emails.send({
        from: "LTS ELITE PREP <info@ltseliteprep.ca>",
        to: email,
        subject: isPassHolder
          ? "Session Booked — LTS ELITE PREP"
          : `Action Required: Payment for your ${programLabel} session`,
        html: userHtml,
      }),
      resend.emails.send({
        from: "LTS System <info@ltseliteprep.ca>",
        to: "paolo@ltseliteprep.ca",
        subject: `New Booking: ${displayName} — ${isPassHolder ? "Pass Usage" : programLabel}`,
        html: `
          <h2>New Session Booking</h2>
          <p><strong>Athlete:</strong> ${displayName}</p>
          <p><strong>School:</strong> ${school || "—"}</p>
          <p><strong>Grade:</strong> ${grade || "—"}</p>
          <p><strong>Parent:</strong> ${parentName || "—"}</p>
          <p><strong>Parent Phone:</strong> ${phone || "—"}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Type:</strong> ${isPassHolder ? "Pass Holder (1 session deducted)" : `${programLabel} (${amount})`}</p>
          <p><strong>Date:</strong> ${dateLabel}</p>
          <p><strong>Time:</strong> ${preferred_time || "TBD"}</p>
        `,
      }),
    ]);

    return NextResponse.json({ success: true, isPassHolder });
  } catch (err) {
    console.error("Book API Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
