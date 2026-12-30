/* ============================================================
   app/privacy/page.tsx
   プライバシーポリシー
   ============================================================ */

import type { Metadata } from "next";
import { scoutEnabled } from "@/lib/scout";
import {
  LegalShell,
  LegalPageHeader,
  LegalSectionHead,
  LegalBody,
  LegalList,
  LegalNote,
  LegalCTA,
  LegalRevisedAt,
} from "@/components/legal";

export const metadata: Metadata = {
  title: "プライバシーポリシー | サッカーセレクション",
  description:
    "サッカーセレクション(AOKAE合同会社)が定める、利用者の個人情報の取扱いに関する方針。",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://soccer-selection.jp/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalShell>
      <LegalPageHeader
        kicker="PRIVACY"
        title="プライバシーポリシー"
        sub="サッカーセレクション(以下「当サイト」)は、利用者の個人情報を尊重し、個人情報の保護に関する法律・関連法令を遵守します。"
      />

      <LegalSectionHead
        num="01"
        label="COLLECT"
        title="取得する個人情報"
        fig="01.B"
      />
      <LegalBody>当サイトは、以下の情報を取得することがあります。</LegalBody>
      <LegalList
        items={[
          "会員登録時にご提供いただく情報(氏名・メールアドレス等)",
          "決済時の情報(クレジットカード番号は Stripe が直接処理し、当サイトは保持しません)",
          "LINE連携時に取得するLINEユーザーID・プロフィール情報",
          "アクセスログ・Cookie・閲覧履歴・端末情報",
          "お問合せフォーム経由でご提供いただく情報",
        ]}
      />

      <LegalSectionHead
        num="02"
        label="PURPOSE"
        title="利用目的"
        fig="02.B"
      />
      <LegalList
        items={[
          "本サービスの提供・運営・改善",
          "会員プランの提供・課金処理・解約手続き",
          "LINE経由のセレクション情報・締切通知の配信",
          "お問合せ・サポート対応",
          "統計データ作成・サービス改善・新機能開発",
          "広告配信(Google AdSense等)の最適化",
        ]}
      />

      <LegalSectionHead
        num="03"
        label="THIRD PARTY"
        title="第三者提供"
        fig="03.B"
      />
      <LegalBody>
        当サイトは、以下の場合を除き、取得した個人情報を第三者に提供しません。
      </LegalBody>
      <LegalList
        items={[
          "利用者本人の同意がある場合",
          "法令に基づき開示が必要な場合",
          "業務委託先(決済・配信・分析等)に必要範囲で開示する場合",
          "統計化・匿名化された情報を集計データとして提供する場合",
        ]}
      />

      <LegalSectionHead
        num="04"
        label="COOKIE & ADS"
        title="Cookie・広告配信"
        fig="04.B"
      />
      <LegalBody>
        当サイトは、第三者配信事業者(Google
        AdSense・Google Analytics・Amazon Associates・楽天アフィリエイト等)を利用しています。これらの事業者はCookieを使用して、利用者の興味に基づく広告を表示することがあります。
      </LegalBody>
      <LegalNote tone="navy">
        Cookieの無効化は、お使いのブラウザの設定から可能です。Google広告設定ページ(https://adssettings.google.com/)からも、パーソナライズド広告を無効化できます。
      </LegalNote>

      <LegalSectionHead
        num="05"
        label="LINE"
        title="LINE連携に関する取扱い"
        fig="05.B"
      />
      <LegalBody>
        LINE連携機能を利用される場合、LINEヤフー株式会社が定める利用規約・プライバシーポリシーに従い、LINEユーザーID・表示名・プロフィール画像を取得します。配信停止はLINE公式アカウントのリッチメニュー「通知停止」または当サイトの設定画面からいつでも行えます。
      </LegalBody>

      <LegalSectionHead
        num="05"
        label="REEL"
        title="わが子リール（動画とAI）に関する取扱い"
        fig="05.R"
      />
      <LegalBody>
        「わが子リール」で選んだ試合動画は、利用者の端末（ブラウザ）の中だけで処理し、当サイトのサーバーには送信・保存しません。AIの場面探しとアドバイスを使う場合に限り、同意をいただいたうえで、動画から切り出した静止画を数枚、回答を作るためにAnthropic社のAI（Claude）へ送ります。送った静止画は当サイトでは保存しません。当サイトが保存するのは、LINEユーザーIDにひもづく書き出し本数・AIの利用回数と、AI候補のうち残された数（精度の確認用の数値）だけです。
      </LegalBody>

      {scoutEnabled() && (
        <>
          <LegalSectionHead num="05" label="SCOUT" title="動画スカウトに関する取扱い" fig="05.S" />
          <LegalBody>
            「動画スカウト」では、保護者が登録した学年・ポジション・都道府県・利き足・紹介文・保護者の氏名とメールアドレス、およびプレー動画をサーバーに保存し、選考と招待の連絡のために利用します。動画は公開せず、応募先のチームと、保護者が許可した場合に限り運営が確認したチームが閲覧できます。保護者の氏名とメールアドレスは、保護者が招待を受けると返事をした場合に限り、そのチームに提供します。
          </LegalBody>
          <LegalBody>
            動画は登録から90日後（応募した場合は、これより遅いときに限り締切の30日後）を過ぎると自動で削除します。保護者はいつでも、保護者ページから動画と登録内容を削除できます。不正利用を防ぐため、チームが動画を開いた記録を保存します。
          </LegalBody>
        </>
      )}

      <LegalSectionHead
        num="05"
        label="FIT"
        title="足と靴の記録に関する取扱い"
        fig="05.F"
      />
      <LegalBody>
        「足と靴の記録」は、18歳以上の保護者による任意の投稿です。学年の区分・足型・足の長さ・靴のブランドとモデルとサイズ・履いた感想を保存し、確認のうえ名前なしで図鑑に掲載し、集計に使います。写真は任意で、位置情報などの付帯情報を消して非公開の場所に保存します。公開に同意いただいた写真だけを、確認のうえ掲載します。同意のない写真は公開せず、足型と靴の相性を調べるためだけに使います。連続投稿を防ぐため、IPアドレスを元に戻せない形に変えた値も保存します。投稿の完了画面に出る削除用リンクから、いつでも記録と写真を削除できます。リンクを失くした場合は、お問合せフォームからご連絡ください。AI足型診断で撮影した写真は、判定のためにAnthropic社のAI（Claude）へ送り、診断だけでは当サイトに保存しません。
      </LegalBody>

      <LegalSectionHead
        num="05"
        label="REPORT"
        title="候補クラブ比較レポートの希望登録に関する取扱い"
        fig="05.P"
      />
      <LegalBody>
        「候補クラブ比較レポート」の希望登録では、メールアドレス・お子さんの学年の区分・お住まいの市区町村・気になるクラブ・知りたいことを保存します。お子さんの氏名は取得しません。レポートの準備に関するお知らせと、内容を決めるための集計にだけ使い、登録された個人の情報をクラブに提供することはありません。削除を希望する場合は、お問合せフォームからご連絡ください。ページの閲覧数・入力開始数・登録数は、個人を特定しない形で流入元ごとに数えます。
      </LegalBody>

      <LegalSectionHead
        num="06"
        label="SECURITY"
        title="安全管理"
        fig="06.B"
      />
      <LegalBody>
        当サイトは、個人情報の漏洩・滅失・毀損を防止するため、必要かつ適切な安全管理措置を講じます。データはSSL/TLSで暗号化通信され、パスワードは一方向ハッシュで保管されます。
      </LegalBody>

      <LegalSectionHead
        num="07"
        label="RIGHTS"
        title="開示・訂正・削除"
        fig="07.B"
      />
      <LegalBody>
        利用者は、自己の個人情報について、開示・訂正・削除を請求する権利を有します。請求はお問合せフォームまたは contact@soccer-selection.jp 宛にご連絡ください。本人確認の上、合理的な期間内に対応します。
      </LegalBody>

      <LegalSectionHead
        num="08"
        label="REVISION"
        title="本ポリシーの改定"
        fig="08.B"
      />
      <LegalBody>
        本ポリシーの内容は、法令変更・サービス改善等に応じて見直し・改定することがあります。重要な変更がある場合は、当サイト上で告知します。
      </LegalBody>

      <LegalCTA
        primary="お問合せ・開示請求"
        primaryHref="/contact"
        secondary="利用規約を見る"
        secondaryHref="/terms"
      />

      <LegalRevisedAt date="2026.12.30" />
    </LegalShell>
  );
}
