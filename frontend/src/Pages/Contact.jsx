import { useState } from "react";
import { submitContact } from "../api";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import "../Styles/Contact.css";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  gender: "",
  phone: "",
  email: "",
  comment: "",
  reasons: { hire: false, collab: false, chat: false },
  satisfaction: 50,
};

const Contact = () => {
  usePageTitle("Contact");

  const { push } = useToast();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        reasons: { ...prev.reasons, [name]: checked },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await submitContact({
        ...formData,
        satisfaction: Number(formData.satisfaction),
      });
      push("Thank you! Your message has been sent.");
      setFormData(EMPTY_FORM);
    } catch (err) {
      push(err.message || "Failed to send message. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contact-page">
      {/* Hero Section */}
      <div className="hero2">
        <div className="hero-content">
          <div className="hero-text">
            <h1>Get In Touch</h1>
            <p>We’d love to hear from you. Reach out with any questions!</p>
          </div>
          <div className="hero-image">
            <img src="/images/contact-hero.avif" alt="" />
          </div>
        </div>
      </div>

      {/* Contact Info Cards */}
      <section className="contact-info-section">
        <div className="contact-card">
          <div className="icon-contact">
            <img src="/images/phone.jpg" alt="" />
          </div>
          <h3>Phone</h3>
          <p>(555) 123-4567</p>
        </div>
        <div className="contact-card">
          <div className="icon-contact">
            <img src="/images/email.png" alt="" />
          </div>
          <h3>Email</h3>
          <p>info@arthub.org</p>
        </div>
        <div className="contact-card">
          <div className="icon-contact">
            <img src="/images/location.jpg" alt="" />
          </div>
          <h3>Address</h3>
          <p>123 Art Street, Creativity City, AC 12345</p>
        </div>
        <div className="contact-card">
          <div className="icon-contact">
            <img src="/images/hours.png" alt="" />
          </div>
          <h3>Hours</h3>
          <p>Mon–Sat: 9AM–6PM, Sun: 10AM–4PM</p>
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact">
        <h2>Send Us a Message</h2>
        <form onSubmit={handleSubmit}>
          <label>
            <span className="names">First Name :</span>
            <input
              type="text"
              name="firstName"
              placeholder="Enter Your First Name"
              required
              value={formData.firstName}
              onChange={handleChange}
            />
          </label>

          <label>
            <span className="names">Last Name :</span>
            <input
              type="text"
              name="lastName"
              placeholder="Enter Your Last Name"
              value={formData.lastName}
              onChange={handleChange}
            />
          </label>

          <div className="gender-wrapper">
            <span className="gender">Gender :</span>
            <label>
              <input
                type="radio"
                name="gender"
                value="Female"
                checked={formData.gender === "Female"}
                onChange={handleChange}
              />
              Female
            </label>
            <label>
              <input
                type="radio"
                name="gender"
                value="Male"
                checked={formData.gender === "Male"}
                onChange={handleChange}
              />
              Male
            </label>
          </div>

          <label>
            <span className="phone">Phone Number :</span>
            <input
              type="tel"
              name="phone"
              placeholder="Enter Your Phone Number"
              value={formData.phone}
              onChange={handleChange}
            />
          </label>

          <label>
            <span className="email">Email :</span>
            <input
              type="email"
              name="email"
              placeholder="Enter your Email"
              required
              value={formData.email}
              onChange={handleChange}
            />
          </label>

          <label>
            <span className="comment">Comment :</span>
            <textarea
              name="comment"
              placeholder="Write your comment"
              required
              rows={5}
              value={formData.comment}
              onChange={handleChange}
            />
          </label>

          <div className="reason-wrapper">
            <span className="reason">Reason for contact :</span>
            <label>
              <input
                type="checkbox"
                name="hire"
                checked={formData.reasons.hire}
                onChange={handleChange}
              />
              Hire
            </label>
            <label>
              <input
                type="checkbox"
                name="collab"
                checked={formData.reasons.collab}
                onChange={handleChange}
              />
              Collab
            </label>
            <label>
              <input
                type="checkbox"
                name="chat"
                checked={formData.reasons.chat}
                onChange={handleChange}
              />
              Chat
            </label>
          </div>

          <label>
            <span className="reason">Satisfaction Level :</span>
            <input
              type="range"
              name="satisfaction"
              min="0"
              max="100"
              value={formData.satisfaction}
              onChange={handleChange}
            />
            <span className="range-value">{formData.satisfaction}%</span>
          </label>

          <button type="submit" className="submit" disabled={sending}>
            {sending ? "Sending..." : "Submit"}
          </button>
        </form>
      </section>
    </div>
  );
};

export default Contact;
