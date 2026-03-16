import React from "react";
import {
  FaInstagram,
  FaTelegram,
  FaYoutube,
  FaLinkedinIn,
} from "react-icons/fa";
import { Link } from "react-router-dom"; // ✅ import Link

const Footer = () => {
  return (
    <footer
      className="text-white border-t border-gray-800"
      style={{
        background: "linear-gradient(135deg, #0d1117, #1e293b)",
        boxShadow: "0 -2px 15px rgba(0, 0, 0, 0.5)",
      }}
    >
      <div className="max-w-[1600px] mx-auto px-6 py-8">
        {/* Mock Data Guidance */}
        <div className="text-center mb-6 py-2 px-4 bg-red-900/20 border border-red-500/30 rounded-lg">
          <p className="text-red-400 text-sm font-medium">
            ⚠️ <b>Note on Data Integrity:</b> Certain market data may be simulated (Mock) if live Yahoo Finance feeds are unavailable or outside market hours.
            This is for demonstration and clear guidance on the dashboard functionality.
          </p>
        </div>
        {/* Title */}
        <div className="text-center mb-6">
          <h4 className="text-purple-300 font-bold text-lg">
            About Stock Dashboard
          </h4>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* About */}
          <div>
            <h5 className="text-purple-300 font-bold mb-2">
              📊 Live Stock Dashboard
            </h5>
            <p className="text-sm text-gray-200">
              Track live stock prices, charts, leaders & losers – powered by{" "}
              <b>Yahoo Finance API</b>.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h5 className="text-purple-300 font-bold mb-2">Quick Links</h5>
            <ul className="space-y-2 text-sm">
              <li><Link to="/home" className="footer-link">Home</Link></li>
              <li><Link to="/dashboard" className="footer-link">Dashboard</Link></li>
              <li><Link to="/feedback" className="footer-link">Feedback</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h5 className="text-purple-300 font-bold mb-2">Contact Us</h5>
            <p className="text-sm">
              📧{" "}
              <a href="mailto:qai6.noreply@gmail.com" className="footer-link">
                qai6.noreply@gmail.com
              </a>
            </p>
            <p className="text-sm">📞 +91 9876543210</p>
            <p className="text-sm">
              📍{" "}
              <a
                href="https://www.google.com/maps?q=KL+University+Vijayawada"
                target="_blank"
                rel="noreferrer"
                className="footer-link"
              >
                Vijayawada, KL University
              </a>
            </p>

            {/* Social Icons */}
            <div className="mt-3 flex gap-3">
              <a href="https://www.instagram.com/projectqai/" className="social-icon"><FaInstagram /></a>
              <a href="https://t.me/yourtelegram" className="social-icon"><FaTelegram /></a>
              <a href="https://www.youtube.com/channel/yourchannel" className="social-icon"><FaYoutube /></a>
              <a href="https://www.linkedin.com/in/project-qai-0a9b94380" className="social-icon"><FaLinkedinIn /></a>
            </div>
          </div>
        </div>

        {/* Feedback message as red note */}
        {/* Feedback message simple red note */}
        <div className="text-center mt-6 text-sm font-semibold text-red-500">
          ⚠️ If you have any issues with this app, please{" "}
          <Link to="/feedback" className="underline font-bold text-red-600">
            give us your feedback
          </Link>
          .
        </div>



        <hr className="border-gray-600 my-6" />
        <div className="text-center text-sm text-gray-300">
          © 2025 Stock Dashboard. All rights reserved.
        </div>
      </div>

      {/* Tailwind-based styles */}
      <style>{`
        .footer-link {
          color: white;
          text-decoration: none;
          transition: color 0.3s ease;
        }
        .footer-link:hover {
          color: #e9d5ff;
        }
        .social-icon {
          color: white;
          font-size: 20px;
          background-color: rgba(255, 255, 255, 0.1);
          padding: 10px;
          border-radius: 50%;
          transition: all 0.3s ease;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .social-icon:hover {
          background-color: #7239a8ff;
          color: #0d1117;
          transform: scale(1.1);
        }
      `}</style>
    </footer>
  );
};

export default Footer;
