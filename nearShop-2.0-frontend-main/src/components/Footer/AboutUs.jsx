import {
  FaStore,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaHandshake
} from "react-icons/fa";

export default function AboutUs() {

  const features = [
    {
      icon: FaMapMarkerAlt,
      title: "Discover Nearby Shops",
      description:
        "Explore shops and businesses near your location."
    },
    {
      icon: FaShoppingBag,
      title: "Convenient Shopping",
      description:
        "Browse products and place orders from local shops."
    },
    {
      icon: FaStore,
      title: "Empower Shopkeepers",
      description:
        "Manage products, inventory and orders digitally."
    },
    {
      icon: FaHandshake,
      title: "Support Local Businesses",
      description:
        "Help neighbourhood businesses grow."
    }
  ];

  return (

    <div className="gns-info-content">

      <section className="gns-info-hero">

        <FaStore />

        <h3>Connecting Local Businesses</h3>

        <p>
          Bringing neighbourhood shops into
          the digital world.
        </p>

      </section>

      <section className="gns-info-section">

        <h3>Who We Are</h3>

        <p>
          GetNearShop is a digital local marketplace
          that connects customers with nearby shops
          and businesses.
        </p>

        <p>
          Our platform makes local shopping more
          convenient while helping shopkeepers
          manage and grow their businesses.
        </p>

      </section>

      <section className="gns-info-section">

        <h3>Our Mission</h3>

        <p>
          To empower local businesses through technology
          and make neighbourhood shopping accessible,
          convenient and digitally connected.
        </p>

      </section>

      <div className="gns-info-grid">

        {features.map((feature) => (

          <article
            className="gns-info-card"
            key={feature.title}
          >

            <div className="gns-info-icon">
              <feature.icon />
            </div>

            <h4>{feature.title}</h4>

            <p>{feature.description}</p>

          </article>

        ))}

      </div>

      <section className="gns-info-section">

        <h3>Our Vision</h3>

        <p>
          To build a connected local marketplace where
          every neighbourhood business has the opportunity
          to grow in the digital economy.
        </p>

      </section>

      <div className="gns-info-tagline">
        Shop nearby. Support local. Shop smarter.
      </div>

    </div>

  );
}