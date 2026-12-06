import { useState } from "react";
import { Capacitor } from "@capacitor/core";

import {
  FaStore,
  FaAndroid,
  FaApple,
  FaInstagram,
  FaFacebook,
  FaLinkedin,
  FaHeart,
  FaDownload,
  FaEnvelope,
  FaPhoneAlt
} from "react-icons/fa";

import { COMPANY_INFO } from "../../constants/LinksUtility";

import FooterModal from "./FooterModal";
import ContactUs from "./ContactUs";
import AboutUs from "./AboutUs";

import "./Footer.css";

export default function Footer({
  showDownload = true
}) {

  const [activeModal, setActiveModal] = useState(null);

  const info = COMPANY_INFO;
  const year = new Date().getFullYear();

  // Hide app download inside native mobile applications
  const isNativeApp = Capacitor.isNativePlatform();

  const canShowDownload = showDownload && !isNativeApp;

  // Use configured URL or existing APK path
  const androidDownloadUrl =
    info.androidAppUrl || "/downloads/getNearShop.apk";

  const closeModal = () => {
    setActiveModal(null);
  };

  return (
    <>
      <footer className="gns-footer">

        <div className="gns-footer-container">

          {/* BRAND */}

          <div className="gns-footer-brand">

            <div className="gns-footer-logo">
              <FaStore />
              <span>GetNearShop</span>
            </div>

            <p>
              Discover nearby shops, explore products
              and support your local businesses.
            </p>

            <p className="gns-footer-tagline">
              {info.tagline}
            </p>

          </div>

          {/* COMPANY */}

          <div className="gns-footer-section">

            <h3>Company</h3>

            <button
              type="button"
              onClick={() => setActiveModal("ABOUT")}
            >
              About Us
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("CONTACT")}
            >
              Contact Us
            </button>

          </div>

          {/* SUPPORT */}

          <div className="gns-footer-section">

            <h3>Help & Support</h3>

            <button
              type="button"
              onClick={() => setActiveModal("CONTACT")}
            >
              Customer Support
            </button>

            {info.email && (
              <a href={`mailto:${info.email}`}>
                <FaEnvelope />
                Email Us
              </a>
            )}

            {info.phone && (
              <a href={`tel:${info.phone}`}>
                <FaPhoneAlt />
                Call Us
              </a>
            )}

          </div>

          {/* DOWNLOAD APP */}

          {canShowDownload && (

            <div className="gns-footer-section">

              <h3>Download Our App</h3>

              <p className="gns-footer-app-description">
                Your nearby shops, now at your fingertips.
              </p>

              {/* ANDROID APK DOWNLOAD */}

              <a
                href={androidDownloadUrl}
                download="getNearShop.apk"
                className="gns-footer-download"
                aria-label="Download GetNearShop Android App"
              >

                <FaAndroid
                  className="gns-download-platform-icon"
                />

                <div className="gns-download-text">

                  <small>Download for</small>

                  <strong>Android</strong>

                  <span className="gns-download-label">
                    Free APK Download
                  </span>

                </div>

                <FaDownload
                  className="gns-download-action-icon"
                />

              </a>

              {/* IOS DOWNLOAD */}

              {info.iosAppUrl && (

                <a
                  href={info.iosAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gns-footer-download"
                  aria-label="Download GetNearShop iOS App"
                >

                  <FaApple
                    className="gns-download-platform-icon"
                  />

                  <div className="gns-download-text">
                    <small>Download for</small>
                    <strong>iOS</strong>
                  </div>

                  <FaDownload
                    className="gns-download-action-icon"
                  />

                </a>

              )}

            </div>

          )}

          {/* SOCIAL MEDIA */}

          <div className="gns-footer-section">

            <h3>Follow Us</h3>

            <div className="gns-footer-socials">

              {info.instagram && (

                <a
                  href={info.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <FaInstagram />
                </a>

              )}

              {info.facebook && (

                <a
                  href={info.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <FaFacebook />
                </a>

              )}

              {info.linkedin && (

                <a
                  href={info.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                >
                  <FaLinkedin />
                </a>

              )}

            </div>

            <a
              href={info.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              getnearshop.in
            </a>

          </div>

        </div>

        {/* COPYRIGHT */}

        <div className="gns-footer-bottom">

          <span>
            © {year} GetNearShop. All rights reserved.
          </span>

          <span className="gns-footer-made-in">
            Made with <FaHeart /> in India 🇮🇳
          </span>

        </div>

      </footer>

      {/* ABOUT US POPUP */}

      {activeModal === "ABOUT" && (

        <FooterModal
          title="About GetNearShop"
          onClose={closeModal}
        >
          <AboutUs />
        </FooterModal>

      )}

      {/* CONTACT US POPUP */}

      {activeModal === "CONTACT" && (

        <FooterModal
          title="Contact Us"
          onClose={closeModal}
        >
          <ContactUs />
        </FooterModal>

      )}

    </>
  );
}