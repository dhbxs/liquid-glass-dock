import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '液态玻璃 Dock 生成器',
  description: '为你的安卓手机生成逼真的 iOS 液态玻璃效果壁纸',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
