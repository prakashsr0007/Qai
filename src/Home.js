// src/Home.js
import React from "react";

function Home() {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col items-center justify-center">
      <h1 className="text-6xl font-extrabold text-purple-400">Welcome to QAi</h1>
      <p className="mt-4 text-lg text-gray-300 max-w-xl text-center">
        Your AI-powered stock prediction and analysis dashboard.  
        Use the navbar above to explore the dashboard, predictions, and more.
      </p>
    </div>
  );
}

export default Home;
