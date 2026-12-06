import { Link } from "react-router-dom";
import {
  FaEnvelope,
  FaPhoneAlt,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaClock,
  FaHeadset,
  FaArrowLeft
} from "react-icons/fa";

import { COMPANY_INFO } from "../../constants/LinksUtility";

import Footer from "../../components/Footer/Footer";
import "./PublicPages.css";

export default function ContactUs() {

  const info = COMPANY_INFO;

  const contacts = [
    {
      title: "Email Support",
      icon: FaEnvelope,
      value: info.email,
      href: `mailto:${info.email}`
    },
    {
      title: "Call Us",
      icon: FaPhoneAlt,
      value: info.phone,
      href: `tel:${info.phone}`
    },
    {
      title: "WhatsApp Support",
      icon: FaWhatsapp,
      value: info.whatsapp,
      href: `https://wa.me/${info.whatsapp.replace(/\D/g, "")}`,
      external: true
    },
    {
      title: "Office Address",
      icon: FaMapMarkerAlt,
      value: info.address
    },
    {
      title: "Working Hours",
      icon: FaClock,
      value: info.supportHours
    }
  ].filter(item => item.value);

  return (
    <div className="gns-public-page">

      <main className="gns-public-container">

        <Link to="/" className="gns-public-back">
          <FaArrowLeft /> Back to Home
        </Link>

        <section className="gns-public-hero">

          <FaHeadset className="gns-public-hero-icon" />

          <h1>Contact Us</h1>

          <p>
            Have a question, suggestion or need assistance?
            The GetNearShop team is here to help.
          </p>

        </section>

        <div className="gns-contact-grid">

          {contacts.map((item) => (
            <article
              className="gns-contact-card"
              key={item.title}
            >

              <div className="gns-contact-icon">
                <item.icon />
              </div>

              <h2>{item.title}</h2>

              {item.href ? (
                <a
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external
                    ? "noopener noreferrer"
                    : undefined}
                >
                  {item.value}
                </a>
              ) : (
                <p>{item.value}</p>
              )}

            </article>
          ))}

        </div>

        <section className="gns-public-content">

          <h2>How can we help you?</h2>

          <p>
            Contact us for assistance with your orders,
            account, shop registration, product listings,
            technical issues or general feedback.
          </p>

          <h2>For Shopkeepers</h2>

          <p>
            Need help registering your shop or managing
            your business on GetNearShop? Reach out to
            our support team.
          </p>

          <h2>For Customers</h2>

          <p>
            We welcome your feedback and questions about
            discovering nearby shops and placing orders.
          </p>

        </section>

      </main>

      <Footer />

    </div>
  );
}