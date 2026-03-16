// src/Login.js
import React, { useState } from "react";
import "./style.css";

export default function Login({ onLogin, onAlert }) {
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [signInData, setSignInData] = useState({ username: "", password: "" });
  const [signUpData, setSignUpData] = useState({ username: "", email: "", password: "" });

  // ✅ Reset helpers
  const resetSignIn = () => setSignInData({ username: "", password: "" });
  const resetSignUp = () => setSignUpData({ username: "", email: "", password: "" });

  // Handles sign-in form submit
  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!signInData.username || !signInData.password) {
      if (onAlert) onAlert("Please enter username and password", "error");
      else alert("Please enter username and password");
      return;
    }

    try {
      const res = await fetch("http://localhost:5001/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signInData)
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Non-JSON login response:", text.substring(0, 500));
        if (onAlert) onAlert("Login failed: " + text.substring(0, 120), "error");
        return;
      }
      const data = await res.json();
      if (data.success) {
        if (onAlert) onAlert(data.message, "success");
        onLogin(signInData.username);
        resetSignIn();
      } else {
        if (onAlert) onAlert(data.message, "error");
        resetSignIn();
      }
    } catch (err) {
      if (onAlert) onAlert("Server error: " + err.message, "error");
    }
  };

  // Handles sign-up form submit
  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!signUpData.username || !signUpData.email || !signUpData.password) {
      if (onAlert) onAlert("Please fill all signup fields", "error");
      else alert("Please fill all signup fields");
      return;
    }

    try {
      const res = await fetch("http://localhost:5001/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signUpData)
      });
      const contentType2 = res.headers.get("content-type") || "";
      if (!contentType2.includes("application/json")) {
        const text = await res.text();
        console.error("Non-JSON signup response:", text.substring(0, 500));
        if (onAlert) onAlert("Signup failed: " + text.substring(0, 120), "error");
        return;
      }
      const data = await res.json();
      if (data.success) {
        if (onAlert) onAlert(data.message, "success");
        onLogin(signUpData.username);
        resetSignUp();
      } else {
        if (onAlert) onAlert(data.message, "error");
        resetSignUp();
      }
    } catch (err) {
      if (onAlert) onAlert("Server error: " + err.message, "error");
    }
  };

  return (
    <div className={`container ${isSignUpMode ? "sign-up-mode" : ""}`}>
      <div className="forms-container">
        <div className="signin-signup">
          {/* Sign In Form */}
          <form className="sign-in-form" onSubmit={handleSignIn}>
            <h2 className="title">Sign in</h2>
            <div className="input-field">
              <i className="fas fa-user"></i>
              <input
                type="text"
                placeholder="Username"
                value={signInData.username}
                onChange={(e) => setSignInData({ ...signInData, username: e.target.value })}
              />
            </div>
            <div className="input-field">
              <i className="fas fa-lock"></i>
              <input
                type="password"
                placeholder="Password"
                value={signInData.password}
                onChange={(e) => setSignInData({ ...signInData, password: e.target.value })}
              />
            </div>
            <input type="submit" value="Login" className="btn solid" />
          </form>

          {/* Sign Up Form */}
          <form className="sign-up-form" onSubmit={handleSignUp}>
            <h2 className="title">Sign up</h2>
            <div className="input-field">
              <i className="fas fa-user"></i>
              <input
                type="text"
                placeholder="Username"
                value={signUpData.username}
                onChange={(e) => setSignUpData({ ...signUpData, username: e.target.value })}
              />
            </div>
            <div className="input-field">
              <i className="fas fa-envelope"></i>
              <input
                type="email"
                placeholder="Email"
                value={signUpData.email}
                onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
              />
            </div>
            <div className="input-field">
              <i className="fas fa-lock"></i>
              <input
                type="password"
                placeholder="Password"
                value={signUpData.password}
                onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
              />
            </div>
            <input type="submit" value="Sign up" className="btn" />
          </form>
        </div>
      </div>

      {/* Panels for toggle animation */}
      <div className="panels-container">
        <div className="panel left-panel">
          <div className="content">
            <h3>New here ?</h3>
            <p>Join us today! Fill in your details to get started.</p>
            <button className="btn transparent" onClick={() => { setIsSignUpMode(true); resetSignIn(); }}>
              Sign up
            </button>
          </div>
          <img src="/img/log.png" className="image" alt="Login illustration" />
        </div>
        <div className="panel right-panel">
          <div className="content">
            <h3>Already have an account?</h3>
            <p>Sign in and continue to your dashboard.</p>
            <button className="btn transparent" onClick={() => { setIsSignUpMode(false); resetSignUp(); }}>
              Sign in
            </button>
          </div>
          <img src="/img/register.png" className="image" alt="Sign up illustration" />
        </div>
      </div>
    </div>
  );
}
