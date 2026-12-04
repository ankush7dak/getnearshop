
import React from "react";
import { Link } from "react-router-dom";
import {
  FaStore,
  FaInstagram,
  FaFacebookF,
  FaLinkedinIn,
  FaEnvelope,
  FaAndroid,
  FaArrowUp,
  FaHeart,
  FaMapMarkerAlt,
  FaGlobe,
  FaExternalLinkAlt
} from "react-icons/fa";

import "./Footer.css";

const footerSections = [
  {
    title: "For Customers",
    links: [
      { label: "Discover Nearby Shops", path: "/customer/nearby-shops" },
      { label: "My Shops", path: "/customer/my-shops" },
      { label: "My Orders", path: "/customer/orders" },
      { label: "My Cart", path: "/customer/cart" },
      { label: "How It Works", path: "/how-it-works" }
    ]
  },
  {
    title: "For Businesses",
    links: [
      { label: "Register Your Shop", path: "/login" },
      { label: "Shopkeeper Dashboard", path: "/shopkeeper" },
      { label: "Partner With Us", path: "/partner-with-us" },
      { label: "Business Support", path: "/contact" }
    ]
  },
  {
    title: "Help & Support",
    links: [
      { label: "About Us", path: "/about" },
      { label: "Contact Us", path: "/contact" },
      { label: "Help Centre", path: "/help" },
      { label: "FAQs", path: "/faq" },
      { label: "Report an Issue", path: "/report-issue" }
    ]
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", path: "/privacy-policy" },
      { label: "Terms & Conditions", path: "/terms-and-conditions" },
      { label: "Cancellation & Refund", path: "/refund-policy" },
      { label: "Delivery Policy", path: "/delivery-policy" },
      { label: "Account Deletion", path: "/delete-account" }
    ]
  }
];

export default function Footer({
  supportEmail = "",
  socialLinks = {},
  showDownload = true
}) {
  const currentYear = new Date().getFullYear();

  const socialPlatforms = [
    {
      name: "Instagram",
      icon: FaInstagram,
      url: socialLinks.instagram
    },
    {
      name: "Facebook",
      icon: FaFacebookF,
      url: socialLinks.facebook
    },
    {
      name: "LinkedIn",
      icon: FaLinkedinIn,
      url: socialLinks.linkedin
    }
  ].filter((platform) => platform.url);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth"
    });
  };

  return (
    <footer className="gns-footer">

      <div className="gns-footer-container">

        {/* BRAND AND NAVIGATION */}

        <div className="gns-footer-main">

          {/* BRAND SECTION */}

          <div className="gns-footer-brand">

            <Link
              to="/"
              className="gns-footer-logo"
              aria-label="GetNearShop home"
            >
              <FaStore aria-hidden="true" />

              <span>
                <span className="gns-brand-green">GETNEAR</span>
                <span className="gns-brand-white">SHOP</span>
              </span>
            </Link>

            <p className="gns-footer-tagline">
              Your neighbourhood, your marketplace.
            </p>

            <p className="gns-footer-description">
              GetNearShop connects customers with local stores.
              Discover nearby shops, explore products, place
              orders and support businesses in your neighbourhood.
            </p>

            <div className="gns-footer-contact">

              <span>
                <FaMapMarkerAlt aria-hidden="true" />
                India
              </span>

              {supportEmail && (
                <a href={`mailto:${supportEmail}`}>
                  <FaEnvelope aria-hidden="true" />
                  {supportEmail}
                </a>
              )}

              <a href="https://getnearshop.in">
                <FaGlobe aria-hidden="true" />
                getnearshop.in
              </a>

            </div>

            {/* SOCIAL MEDIA */}

            {(socialPlatforms.length > 0 || supportEmail) && (
              <div className="gns-footer-socials">

                {socialPlatforms.map(({ name, icon: Icon, url }) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`GetNearShop on ${name}`}
                    title={name}
                  >
                    <Icon aria-hidden="true" />
                  </a>
                ))}

                {supportEmail && (
                  <a
                    href={`mailto:${supportEmail}`}
                    aria-label="Email GetNearShop support"
                    title="Email support"
                  >
                    <FaEnvelope aria-hidden="true" />
                  </a>
                )}

              </div>
            )}

          </div>

          {/* FOOTER NAVIGATION LINKS */}

          {footerSections.map((section) => (
            <nav
              key={section.title}
              className="gns-footer-section"
              aria-label={section.title}
            >
              <h3>{section.title}</h3>

              <ul>
                {section.links.map((link) => (
                  <li key={link.path}>
                    <Link to={link.path}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

            </nav>
          ))}

        </div>

        {/* APP DOWNLOAD SECTION */}

        {showDownload && (
          <div className="gns-footer-app-section">

            <div className="gns-footer-app-info">

              <div className="gns-footer-app-icon">
                <FaAndroid aria-hidden="true" />
              </div>

              <div>
                <h3>Shop local. Shop smarter.</h3>

                <p>
                  Explore neighbourhood stores anytime with
                  the GetNearShop application.
                </p>
              </div>

            </div>

            <a
              href="/downloads/getNearShop.apk"
              className="gns-footer-download"
              download
            >
              <FaAndroid aria-hidden="true" />

              <span>
                <small>Download for</small>
                <strong>Android</strong>
              </span>

              <FaExternalLinkAlt
                className="gns-download-arrow"
                aria-hidden="true"
              />
            </a>

          </div>
        )}

        {/* COPYRIGHT SECTION */}

        <div className="gns-footer-bottom">

          <p className="gns-footer-copyright">
            &copy; {currentYear} GetNearShop.
            All rights reserved.
          </p>

          <div className="gns-footer-bottom-links">

            <Link to="/privacy-policy">
              Privacy
            </Link>

            <span aria-hidden="true">•</span>

            <Link to="/terms-and-conditions">
              Terms
            </Link>

            <span aria-hidden="true">•</span>

            <Link to="/contact">
              Support
            </Link>

          </div>

          <button
            type="button"
            className="gns-footer-scroll-top"
            onClick={scrollToTop}
            aria-label="Scroll to top"
            title="Back to top"
          >
            <FaArrowUp aria-hidden="true" />
          </button>

        </div>

        {/* MADE IN INDIA */}

        <div className="gns-footer-made-in">

          <span>Made with</span>

          <FaHeart
            className="gns-footer-heart"
            aria-label="love"
          />

          <span>in India 🇮🇳</span>

        </div>

      </div>

    </footer>
  );
}
