import { aiGateUrl } from '@/lib/ai-gate';
import { NextRequest, NextResponse } from 'next/server'
import { spendAi } from '@/lib/ai-limit'

export async function POST(req: NextRequest) {
  try {
    const { timing, position, grade } = await req.json()
    const limited = await spendAi(req)
    if (limited) return limited

    const response = await fetch(aiGateUrl('soccer-nutrition-advice'), {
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
          content: `ジュニアサッカー選手への栄養アドバイスを100文字以内で。${String(timing ?? '').slice(0, 60)}・ポジション:${String(position || '不明').slice(0, 20)}・${String(grade ?? '').slice(0, 20)}。具体的な食事例を1つ含めてください。`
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
