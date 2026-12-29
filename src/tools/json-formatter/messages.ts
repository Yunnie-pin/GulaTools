import { defineMessages } from "@/i18n/locale"

export const messages = defineMessages(
  {
    indent: "Indentasi",
    spaces: (n: number) => `${n} spasi`,
    more: (n: number) => `dan ${n} lainnya`,
    duplicateKeys: (keys: string) =>
      `Key ganda dalam satu objek: ${keys}. Semuanya dipertahankan di hasil, tetapi kebanyakan parser hanya memakai nilai terakhir.`,
  },
  {
    indent: "Indentation",
    spaces: (n: number) => `${n} spaces`,
    more: (n: number) => `and ${n} more`,
    duplicateKeys: (keys: string) =>
      `Duplicate keys in the same object: ${keys}. All of them are kept in the output, but most parsers only use the last value.`,
  },
  {
    indent: "インデント",
    spaces: (n) => `スペース ${n} 個`,
    more: (n) => `他 ${n} 件`,
    duplicateKeys: (keys) =>
      `同じオブジェクト内でキーが重複しています: ${keys}。出力にはすべて残していますが、多くのパーサーは最後の値だけを使います。`,
  },
)
