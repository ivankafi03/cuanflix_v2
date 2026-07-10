"use client"
import { useState } from "react"

export default function GameTestPage() {
  const [clickCount, setClickCount] = useState(0)

  return (
    <div className="p-10 text-center">
      <h1 className="text-xl font-bold mb-4">Game Test Page</h1>
      <p className="mb-4">Click count: <span id="click-count">{clickCount}</span></p>
      
      <button
        id="test-btn"
        onClick={() => setClickCount(prev => prev + 1)}
        className="bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white font-bold py-2 px-6 rounded-lg cursor-pointer"
      >
        Click Me
      </button>
    </div>
  )
}
