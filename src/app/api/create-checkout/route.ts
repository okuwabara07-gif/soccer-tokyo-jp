import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getSession } from '@/lib/session'
import { getMembership } from '@/lib/membership'
import { MEMBER_PRICE, MEMBER_PRICE_LABEL } from '@/lib/plan'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-01-27.acacia' })

export async function POST(req: NextRequest) {
  try {
    const { plan } = await req.json()
    if (plan !== 'standard') return NextResponse.json({ error: 'このプランの新しい受付は終了しました' }, { status: 400 })

    // 会員機能はLINEのIDにひも付くので、ログインなしでは決済に進ませない
    const sess = await getSession()
    if (!sess) return NextResponse.json({ error: 'LINEログインが必要です' }, { status: 401 })
    const lineUserId = sess.uid
    if ((await getMembership(lineUserId)).plan) return NextResponse.json({ error: 'すでに会員です。マイページをご確認ください。' }, { status: 409 })

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'jpy',
          product_data: { name: `サッカーセレクション会員（${MEMBER_PRICE_LABEL}）` },
          unit_amount: MEMBER_PRICE,
          recurring: { interval: 'month' },
        },
        quantity: 1,
      }],
      mode: 'subscription',
      metadata: { line_user_id: lineUserId, plan },
      subscription_data: { metadata: { line_user_id: lineUserId, plan } },
      success_url: `${req.nextUrl.origin}/member/success?plan=${plan}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.nextUrl.origin}/member`,
    })

    return NextResponse.json({ url: session.url })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
