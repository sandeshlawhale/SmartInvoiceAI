import { Github, Linkedin, Mail, Globe } from "lucide-react";

// "How it works" is left out: it is the section right after the hero, and the footer links it
export const NAV_LINKS = [
    { name: "Features", href: "/#features" },
    { name: "Pricing", href: "/#pricing" },
    { name: "FAQ", href: "/#faq" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
];

export const FOOTER_LINKS = {
    product: [
        { name: "How it works", href: "/#how" },
        { name: "Features", href: "/#features" },
        { name: "Pricing", href: "/#pricing" },
        { name: "FAQ", href: "/#faq" },
    ],
    company: [
        { name: "About", href: "/about" },
        { name: "Contact", href: "/contact" },
        { name: "Log in", href: "/login" },
        { name: "Create an account", href: "/register" },
    ],
    legal: [
        { name: "Terms", href: "/terms" },
        { name: "Refund policy", href: "/refund-policy" },
        { name: "Privacy", href: "/privacy" },
    ],
};

export const CONTACT_EMAIL = "sandeshlawhale@gmail.com";

export const SOCIAL_LINKS = [
    { name: "Email", href: `mailto:${CONTACT_EMAIL}`, icon: Mail },
    { name: "GitHub", href: "https://github.com/sandeshlawhale", icon: Github },
    { name: "LinkedIn", href: "https://linkedin.com/in/sandeshlawhale", icon: Linkedin },
    { name: "Portfolio", href: "https://sandeshlawhale.com", icon: Globe },
];
