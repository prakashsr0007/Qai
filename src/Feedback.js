import React, { useState } from "react";

const FeedbackForm = ({ onAlert }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    feedback: "",
    company: "",
    rating: 0,
  });
  const [successMessage, setSuccessMessage] = useState(""); // new state

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRating = (stars) => {
    setFormData({ ...formData, rating: stars });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:5001/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setSuccessMessage("✅ Thank you for sending your feedback!");
        setFormData({ name: "", email: "", feedback: "", company: "", rating: 0 });

        // hide the message after 5 seconds
        setTimeout(() => setSuccessMessage(""), 5000);
      } else {
        if (onAlert) onAlert(result.message, "error");
        setSuccessMessage("⚠️ " + result.message);
      }
    } catch (err) {
      console.error(err);
      if (onAlert) onAlert("Something went wrong. Try again.", "error");
      setSuccessMessage("⚠️ Something went wrong. Try again.");
    }
  };

  return (
    <div style={styles.section}>
      <h2 style={styles.heading}>💬 Feedback Form</h2>
      <form onSubmit={handleSubmit} style={styles.form}>
        <label style={styles.label}>Your Name</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          style={styles.input}
          required
        />

        <label style={styles.label}>Your Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          style={styles.input}
          required
        />

        <label style={styles.label}>Your Feedback</label>
        <textarea
          name="feedback"
          value={formData.feedback}
          onChange={handleChange}
          style={styles.textarea}
          required
        />

        <label style={styles.label}>Do you want me to add any company?</label>
        <input
          type="text"
          name="company"
          value={formData.company}
          onChange={handleChange}
          style={styles.input}
        />

        <label style={styles.label}>Rate Your Experience</label>
        <div style={styles.rating}>
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              style={{
                ...styles.star,
                color: formData.rating >= star ? "#facc15" : "#ccc",
              }}
              onClick={() => handleRating(star)}
            >
              ★
            </span>
          ))}
        </div>

        <button
          type="submit"
          style={styles.button}
          disabled={!formData.name || !formData.email || !formData.feedback || !formData.rating}
        >
          Submit Feedback
        </button>

        {successMessage && <p style={styles.success}>{successMessage}</p>}
      </form>
    </div>
  );
};

const styles = {
  section: {
    width: "100%",
    padding: "40px 20px",
    background: "linear-gradient(135deg, #0f172a, #1e293b)",
    color: "white",
    textAlign: "center",
  },
  heading: {
    marginBottom: "20px",
    fontSize: "24px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    maxWidth: "600px",
    margin: "0 auto",
    textAlign: "left",
  },
  label: {
    fontSize: "16px",
    fontWeight: "bold",
    marginBottom: "4px",
    color: "#e2e8f0",
  },
  input: {
    width: "100%",
    padding: "12px",
    borderRadius: "8px",
    border: "2px solid #8b5cf6",
    background: "#0f172a",
    color: "white",
    fontSize: "15px",
    outline: "none",
  },
  textarea: {
    width: "100%",
    height: "120px",
    padding: "12px",
    borderRadius: "8px",
    border: "2px solid #8b5cf6",
    background: "#0f172a",
    color: "white",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
  },
  rating: {
    display: "flex",
    justifyContent: "flex-start",
    gap: "8px",
    fontSize: "26px",
    cursor: "pointer",
  },
  star: {
    transition: "0.3s",
  },
  button: {
    marginTop: "15px",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#8b5cf6",
    color: "white",
    fontSize: "16px",
    cursor: "pointer",
    transition: "0.3s",
  },
  success: {
    marginTop: "15px",
    color: "#22c55e",
    fontWeight: "bold",
  },
};

export default FeedbackForm;
