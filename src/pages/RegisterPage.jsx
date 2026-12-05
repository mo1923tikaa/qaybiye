import React, { useState } from "react";
import "./RegisterPage.css";

const BUSINESS_CATEGORIES = [
  "Dukaan",
  "Supermarket",
  "Farmashiyo",
  "Makhaayad",
  "Elektaroonig",
  "Dharka",
  "Jumlo",
  "Ganacsi kale",
];

export default function RegisterPage({ onRegister }) {
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("Dukaan");

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanOwner = ownerName.trim();
    if (!cleanName || !cleanOwner) return;

    onRegister({
      name: cleanName,
      ownerName: cleanOwner,
      phone: phone.trim(),
      category,
    });
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-brand">
          <div className="register-logo">Q</div>
          <div>
            <h1>QAYBIYE</h1>
            <p>Xisaabta ganacsiga &amp; nidaamka iibka (POS)</p>
          </div>
        </div>

        <form className="register-form" onSubmit={handleSubmit}>
          <div className="register-field">
            <label htmlFor="shop-name">Magaca ganacsiga / dukaanka</label>
            <input
              id="shop-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="owner-name">Magacaaga</label>
            <input
              id="owner-name"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="shop-phone">Teleefonka</label>
            <input
              id="shop-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="register-field">
            <label htmlFor="shop-category">Nooca ganacsiga</label>
            <select
              id="shop-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="register-submit-btn">
            Bilow QAYBIYE
          </button>
        </form>
      </div>
    </div>
  );
}
