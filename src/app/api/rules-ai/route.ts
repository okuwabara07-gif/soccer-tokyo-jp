import { aiGateUrl } from '@/lib/ai-gate';
import { NextRequest, NextResponse } from 'next/server'
import { spendAi } from '@/lib/ai-limit'

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json()
    if (typeof question !== 'string' || !question.trim()) return NextResponse.json({ error: '質問を入力してください。' }, { status: 400 })
    const limited = await spendAi(req)
    if (limited) return limited

    const response = await fetch(aiGateUrl('soccer-rules-ai'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        messages: [{
          role: 'user',
          content: `ジュニアサッカーのルールや用語について簡潔に答えてください（100文字以内）。質問：${question.slice(0, 300)}`
        }]
      })
    })
    const data = await response.json()
    const answer = data.content?.[0]?.text || ''
    return NextResponse.json({ answer })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
