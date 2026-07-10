"use client"
import React from "react"
import Script from "next/script"

interface PromoBannerProps {
  isVip?: boolean
}

export default function PromoBanner({ isVip = false }: PromoBannerProps) {
  if (isVip) return null

  return (
    <div className="hidden md:block w-full select-none mt-3 flex justify-center items-center">
      <div id="container-863f6aef8282a41ad5ebdefcf161468b" className="w-full flex justify-center items-center"></div>
      <Script 
        src="https://pl29429652.effectivecpmnetwork.com/863f6aef8282a41ad5ebdefcf161468b/invoke.js"
        strategy="lazyOnload"
        data-cfasync="false"
        async
      />
    </div>
  )
}
