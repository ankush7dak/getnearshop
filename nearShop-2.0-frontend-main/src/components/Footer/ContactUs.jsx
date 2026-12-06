import {
  FaEnvelope,
  FaPhoneAlt,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaClock,
  FaHeadset
} from "react-icons/fa";

import { COMPANY_INFO } from "../../constants/LinksUtility";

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
      href: `https://wa.me/${(
        info.whatsapp || ""
      ).replace(/\D/g, "")}`,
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

    <div className="gns-info-content">

      <section className="gns-info-hero">

        <FaHeadset />

        <h3>How can we help you?</h3>

        <p>
          Have a question, suggestion or need assistance?
          Connect with the GetNearShop support team.
        </p>

      </section>

      <div className="gns-info-grid">

        {contacts.map((item) => (

          <article
            key={item.title}
            className="gns-info-card"
          >

            <div className="gns-info-icon">
              <item.icon />
            </div>

            <h4>{item.title}</h4>

            {item.href ? (

              <a
                href={item.href}
                target={
                  item.external ? "_blank" : undefined
                }
                rel={
                  item.external
                    ? "noopener noreferrer"
                    : undefined
                }
              >
                {item.value}
              </a>

            ) : (

              <p>{item.value}</p>

            )}

          </article>

        ))}

      </div>

      {!contacts.length && (
        <p className="gns-info-empty">
          Contact details will be available soon.
        </p>
      )}

      <section className="gns-info-section">

        <h3>Customer Support</h3>

        <p>
          Get assistance with your account, orders,
          nearby shops and technical issues.
        </p>

      </section>

      <section className="gns-info-section">

        <h3>Shopkeeper Support</h3>

        <p>
          Contact us for assistance with shop
          registration, product management,
          inventory and customer orders.
        </p>

      </section>

      <section className="gns-info-section">

        <h3>Feedback & Suggestions</h3>

        <p>
          Your feedback helps us improve GetNearShop
          and build a better local shopping experience.
        </p>

      </section>

    </div>

  );
}