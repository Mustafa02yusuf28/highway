import React from "react";
import { Link } from "react-router-dom";

function Home() {
  return (
    <header className="hero">
      <div className="hero-content">
        <h1>Highway Buddy</h1>
        <p>Road help and rest — mechanics & restaurants, exactly when you need them.</p>
        <div className="hero-buttons">
          <Link to="/mechanics"><button className="hero-btn">Find Mechanics</button></Link>
          <Link to="/restaurants"><button className="hero-btn">Nearby Restaurants</button></Link>
        </div>
      </div>
    </header>
  );
}

export default Home;
