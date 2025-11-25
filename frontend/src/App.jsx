import { useState } from 'react'
import NewsDetector from './components/NewsDetector'
import Header from './components/Header'
import Footer from './components/Footer'

function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        <NewsDetector />
      </main>
      <Footer />
    </div>
  )
}

export default App

