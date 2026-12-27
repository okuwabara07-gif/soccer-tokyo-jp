/* ============================================================
   app/tokushoho/page.tsx
   特定商取引法に基づく表記
   ============================================================ */

import type { Metadata } from "next";
import {
  LegalShell,
  LegalPageHeader,
  LegalSectionHead,
  LegalBody,
  LegalRow,
  LegalTable,
  LegalList,
  LegalNote,
  LegalCTA,
  LegalRevisedAt,
  FONT_SANS,
} from "@/components/legal";

export const metadata: Metadata = {
  title: "特定商取引法に基づく表記 | サッカーセレクション",
  description:
    "特定商取引に関する法律第11条に基づき、サッカーセレクションの販売事業者・販売価格・支払方法・解約等を表示しています。",
};

export default function TokushohoPage() {
  return (
    <LegalShell>
      <LegalPageHeader
        kicker="LEGAL"
        title="特定商取引法に基づく表記"
        sub="特定商取引に関する法律第11条(通信販売についての広告)に基づき、本サービスに関する以下の事項を表示します。"
      />

      <LegalSectionHead
        num="01"
        label="SELLER"
        title="販売事業者"
        fig="01.D"
      />
      <LegalTable>
        <LegalRow label="販売事業者">AOKAE 合同会社</LegalRow>
        <LegalRow label="代表責任者">請求があれば遅滞なく開示します</LegalRow>
        <LegalRow label="所在地">請求があれば遅滞なく開示します</LegalRow>
        <LegalRow label="電話番号">
          請求があれば遅滞なく開示します
          <div
            className="mt-1 text-[11px] text-[#0B1F3A]/50"
            style={{ fontFamily: FONT_SANS }}
          >
            ※お問い合わせはメールまたはお問合せフォームで承ります
          </div>
        </LegalRow>
        <LegalRow label="メール">contact@soccer-selection.jp</LegalRow>
        <LegalRow label="URL">https://soccer-selection.jp</LegalRow>
      </LegalTable>

      <LegalSectionHead num="02" label="PRICE" title="販売価格" fig="02.D" />
      <LegalTable>
        <LegalRow label="会員（月額）">
          ¥300 / 月
          <div
            className="mt-0.5 text-[11px] text-[#0B1F3A]/50"
            style={{ fontFamily: FONT_SANS }}
          >
            (税込・自動更新)
          </div>
        </LegalRow>
      </LegalTable>
      <LegalNote tone="navy">
        提供内容は会員のご案内ページに記載しています。申込前に、カード登録不要の3日間お試しを利用できます。お試しから自動で課金されることはありません。旧プラン(パパママ応援・プレミアム)の新しい受付は終了しました。
      </LegalNote>

      <LegalSectionHead
        num="03"
        label="EXTRA"
        title="販売価格以外の必要料金"
        fig="03.D"
      />
      <LegalBody>
        インターネット接続料金・通信料金は利用者の負担となります。その他、追加で費用が発生することはありません。
      </LegalBody>

      <LegalSectionHead
        num="04"
        label="PAYMENT"
        title="支払方法・時期"
        fig="04.D"
      />
      <LegalList
        items={[
          "支払方法 · クレジットカード(Stripe決済)",
          "対応カード · VISA / Mastercard / JCB / American Express / Diners",
          "月額プラン · 毎月の課金日に自動決済",
        ]}
      />

      <LegalSectionHead
        num="05"
        label="DELIVERY"
        title="サービス提供時期"
        fig="05.D"
      />
      <LegalBody>
        決済完了後、即時に有料機能をご利用いただけます。物理的な商品の配送は行いません(デジタルコンテンツのため)。
      </LegalBody>

      <LegalSectionHead
        num="06"
        label="CANCEL"
        title="解約・返金"
        fig="06.D"
      />
      <LegalList
        items={[
          "月額プランは、マイページから次回更新日の前日までに解約手続きを行うことで、翌月以降の課金が停止します。解約後も、支払い済みの期間は利用できます。",
          "受付を終了した6ヶ月一括プランは、購入から180日間ご利用いただけます。購入後の返金には応じません。",
          "3日間お試しは、終了後に自動で課金されることはありません。",
          "デジタルコンテンツの性質上、購入後の返金は原則として承りません。",
          "システム障害等、当サイトの責に帰すべき事由による解約はこの限りではありません。",
        ]}
      />

      <LegalSectionHead num="07" label="ENV" title="動作環境" fig="07.D" />
      <LegalList
        items={[
          "スマートフォン · iOS Safari 最新版 / Android Chrome 最新版",
          "PC · Chrome / Edge / Safari / Firefox 最新版",
          "LINE連携機能 · LINE 最新版が必要です",
        ]}
      />

      <LegalSectionHead
        num="08"
        label="DEFECTS"
        title="特別条件"
        fig="08.D"
      />
      <LegalBody>
        未成年者の利用は、保護者の同意を得た上で行うものとします。利用者が未成年の場合、保護者が本規約に同意したものとみなします。
      </LegalBody>

      <LegalCTA
        primary="料金プランを見る"
        primaryHref="/plan"
        secondary="お問合せ"
        secondaryHref="/contact"
      />

      <LegalRevisedAt date="2026.05.21" />
    </LegalShell>
  );
}
