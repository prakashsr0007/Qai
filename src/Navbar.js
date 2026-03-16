// src/Navbar.js
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { User } from 'lucide-react';

function Navbar({ onLogout }) {
  const navigate = useNavigate(); // ✅ for redirect
  const username = localStorage.getItem("qai_user") || "Profile";

  return (
    <nav className="sticky top-0 z-50 h-24 bg-gray-900 text-white px-6 flex items-center justify-between shadow-md border-b border-gray-800">
      <Link to="/dashboard" className="group flex items-center gap-2">
        <h1 className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(168,85,247,0.5)] group-hover:drop-shadow-[0_0_20px_rgba(168,85,247,0.8)] transition-all duration-300">
          QAi
        </h1>
      </Link>
      <div className="flex items-center gap-6">
        <Link to="/home" className="hover:text-purple-300 font-medium transition-colors">
          Home
        </Link>
        <Link to="/dashboard" className="hover:text-purple-300 font-medium">
          Dashboard
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <Link
          to="/profile"
          className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-purple-500 rounded-lg transition-colors text-purple-300"
          title="View Profile"
        >
          <User className="w-5 h-5" />
          <span className="hidden sm:inline font-medium">{username}</span>
        </Link>
        <button
          onClick={() => {
            onLogout();
            navigate("/");
          }}
          className="px-4 py-2 bg-red-600/90 hover:bg-red-600 rounded-lg font-medium transition-colors"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
