// Admin contact shown on the login page and in the demo banner.
// Override at build time with VITE_ADMIN_CONTACT_EMAIL.
export const ADMIN_CONTACT_EMAIL =
    import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'shahinproffesional@gmail.com';

export const ACCESS_REQUEST_SUBJECT = 'Auditron access request';

export const accessRequestMailto = () =>
    `mailto:${ADMIN_CONTACT_EMAIL}?subject=${encodeURIComponent(ACCESS_REQUEST_SUBJECT)}`;

// Web compose fallback for machines without a default mail app (mailto: does nothing there)
export const accessRequestGmail = () =>
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ADMIN_CONTACT_EMAIL)}&su=${encodeURIComponent(ACCESS_REQUEST_SUBJECT)}`;
