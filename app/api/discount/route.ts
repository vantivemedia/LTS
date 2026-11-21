import { NextResponse } from "next/server";
import { PRO_PRODUCTS, type ProProductId } from "@/lib/pro-slots";
import { discountedPrice, findDiscount } from "@/lib/discounts";

// Lets the booking form preview a code's effect. The booking route re-checks the code itself.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const product = PRO_PRODUCTS[String(body.product || "") as ProProductId];
    if (!product) return NextResponse.json({ valid: false, error: "Choose a session type first" }, { status: 400 });

    const result = findDiscount(body.code, String(body.product) as ProProductId);
    if (!result.ok) return NextResponse.json({ valid: false, error: result.error });

    const { discount } = result;
    return NextResponse.json({
      valid: true,
      code: discount.code,
      label: discount.label,
      percent: discount.percent,
      originalPrice: product.price,
      price: discountedPrice(product.price, discount.percent),
    });
  } catch {
    return NextResponse.json({ valid: false, error: "Couldn't check that code. Please try again." }, { status: 500 });
  }
}
