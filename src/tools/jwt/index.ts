import { KeyRound } from "lucide-react"
import { lazy } from "react"
import type { Tool } from "@/lib/tool"

export const jwt: Tool = {
  id: "jwt",
  name: "JWT",
  short: "Decode · Verify · Sign",
  description: {
    id: "Decode JWT, cek masa berlaku, verifikasi signature, atau buat token baru dengan HMAC, RSA, ECDSA, atau EdDSA.",
    en: "Decode JWTs, check expiry, verify signatures, or sign new tokens with HMAC, RSA, ECDSA, or EdDSA.",
    ja: "JWT をデコードし、有効期限と署名を確認します。HMAC、RSA、ECDSA、EdDSA で新しいトークンも署名できます。",
  },
  category: "crypto",
  keywords: ["jwt", "token", "jose", "jws", "bearer", "decode", "verify", "signature", "sign", "encode"],
  sensitive: { options: ["mode", "signSettings.alg", "signSettings.expiresIn", "signSettings.issuedAt"] },
  icon: KeyRound,
  Component: lazy(() => import("./Tool")),
}
