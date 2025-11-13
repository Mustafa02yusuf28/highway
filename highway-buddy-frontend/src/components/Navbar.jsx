import React from "react";
import { FaRoad } from "react-icons/fa";

function Navbar() {
  return (
    <nav className="navbar">
      <div className="logo">
        <FaRoad className="logo-icon" />
        <span className="logo-text">Highway Buddy</span>
      </div>
      <ul className="nav-links">
        <li><a href="#features">Features</a></li>
        <li><a href="#mechanics">Mechanics</a></li>
        <li><a href="#restaurants">Restaurants</a></li>
        <li><a href="#petrol-pumps">Petrol Pumps</a></li>
        <li><a href="#about">About</a></li>
        <li><a href="#contact">Contact</a></li>
      </ul>
    </nav>
  );
}

export default Navbar;
