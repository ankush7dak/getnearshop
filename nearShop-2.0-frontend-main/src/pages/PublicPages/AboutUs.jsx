import { Link } from "react-router-dom";
import {
  FaStore,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaHandshake,
  FaArrowLeft
} from "react-icons/fa";

import Footer from "../../components/Footer/Footer";
import "./PublicPages.css";

export default function AboutUs() {

  const features = [
    {
      icon: FaMapMarkerAlt,
      title: "Discover Nearby Shops",
      description:
        "Find local shops and businesses around your location."
    },
    {
      icon: FaShoppingBag,
      title: "Shop Conveniently",
      description:
        "Explore products and place orders from nearby shops."
    },
    {
      icon: FaStore,
      title: "Empowering Shopkeepers",
      description:
        "Manage inventory, orders and customers digitally."
    },
    {
      icon: FaHandshake,
      title: "Support Local Businesses",
      description:
        "Build stronger connections between customers and local shops."
    }
  ];

  return (
    <div className="gns-public-page">

      <main className="gns-public-container">

        <Link to="/" className="gns-public-back">
          <FaArrowLeft /> Back to Home
        </Link>

        <section className="gns-public-hero">

          <FaStore className="gns-public-hero-icon" />

          <h1>About GetNearShop</h1>

          <p>
            Connecting local shops with digital customers.
          </p>

        </section>

        <section className="gns-public-content">

          <h2>Who We Are</h2>

          <p>
            GetNearShop is a local marketplace platform
            designed to connect customers with nearby
            shops and businesses.
          </p>

          <p>
            We aim to make local shopping more accessible,
            convenient and digitally connected while
            helping small businesses grow.
          </p>

          <h2>Our Mission</h2>

          <p>
            To empower local shopkeepers with digital
            technology and provide customers with an
            easy way to discover and shop from businesses
            in their neighbourhood.
          </p>

        </section>

        <div className="gns-contact-grid">

          {features.map((feature) => (
            <article
              className="gns-contact-card"
              key={feature.title}
            >

              <div className="gns-contact-icon">
                <feature.icon />
              </div>

              <h2>{feature.title}</h2>

              <p>{feature.description}</p>

            </article>
          ))}

        </div>

        <section className="gns-public-content">

          <h2>Our Vision</h2>

          <p>
            To create a connected local shopping ecosystem
            where neighbourhood businesses can grow
            alongside modern digital marketplaces.
          </p>

          <Link
            to="/contact-us"
            className="gns-public-button"
          >
            Get in Touch
          </Link>

        </section>

      </main>

      <Footer />

    </div>
  );
}