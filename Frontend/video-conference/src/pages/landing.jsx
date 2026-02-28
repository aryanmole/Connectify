import React from 'react';
import "../App.css";
import { Link } from "react-router-dom";


export default function LandingPage() {
  return (
    <div className="landingPageContainer">
        <nav>
            <div className="navHeader">
                <h2>Connectify Video Call</h2>
            </div>

            <div className="navList">
                <Link to="/auth">Join as Guest</Link>
                <Link to="/auth">Register</Link>
                <Link to="/auth">Login</Link>
            </div>

        </nav>

        <div className="landingMainContainer">
            <div>
                <h1><span style={{ color: "var(--neo-orange)" }}>Connect</span> with your loved one&apos;s</h1>

                <p>Cover a distance by Connectify Video Call</p>

                <Link to="/auth" className="nb-cta">Get Started</Link>
            </div>

             <div>
                <img src="/mobile.png" alt="mobile" />
             </div>
        </div>
    </div>

  );
}
