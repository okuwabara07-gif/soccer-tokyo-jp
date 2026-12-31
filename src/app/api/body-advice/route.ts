import { aiGateUrl } from '@/lib/ai-gate';
import { NextRequest, NextResponse } from 'next/server'
import { spendAi } from '@/lib/ai-limit'

export async function POST(req: NextRequest) {
  try {
    const { height, weight, grade, bmi, status } = await req.json()
    const limited = await spendAi(req)
    if (limited) return limited

    const response = await fetch(aiGateUrl('soccer-body-advice'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: `ジュニアサッカー選手の体格診断コメントを80文字以内で書いてください。身長${String(height ?? '').slice(0, 8)}cm・体重${String(weight ?? '').slice(0, 8)}kg・${String(grade ?? '').slice(0, 20)}・BMI${String(bmi ?? '').slice(0, 8)}・判定:${String(status ?? '').slice(0, 40)}。前向きなアドバイスを1つ含めてください。`
        }]
      })
    })
    const data = await response.json()
    const advice = data.content?.[0]?.text || ''
    return NextResponse.json({ advice })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
