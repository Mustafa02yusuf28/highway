import React from "react";

function Mechanics() {
  const mechanicsList = [
    { name: "AutoFix Garage", distance: "2 km", rating: 4.5 },
    { name: "Rapid Repair", distance: "3 km", rating: 4.2 },
    { name: "Quick Mechanics", distance: "5 km", rating: 4.0 },
  ];

  return (
    <div className="page-container">
      <h2>Nearby Mechanics</h2>
      <div className="list-cards">
        {mechanicsList.map((mechanic, idx) => (
          <div key={idx} className="card">
            <h3>{mechanic.name}</h3>
            <p>Distance: {mechanic.distance}</p>
            <p>Rating: {mechanic.rating} ⭐</p>
            <button className="hero-btn">Navigate</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Mechanics;
