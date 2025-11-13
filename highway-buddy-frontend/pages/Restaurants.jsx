import React from "react";

function Restaurants() {
  const restaurantList = [
    { name: "Highway Diner", distance: "1.5 km", rating: 4.3 },
    { name: "Roadside Cafe", distance: "2.5 km", rating: 4.1 },
    { name: "Fuel Stop Eats", distance: "4 km", rating: 4.0 },
  ];

  return (
    <div className="page-container">
      <h2>Nearby Restaurants</h2>
      <div className="list-cards">
        {restaurantList.map((restaurant, idx) => (
          <div key={idx} className="card">
            <h3>{restaurant.name}</h3>
            <p>Distance: {restaurant.distance}</p>
            <p>Rating: {restaurant.rating} ⭐</p>
            <button className="hero-btn">Navigate</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Restaurants;
