import { Link } from 'react-router-dom'
import { FaTwitter, FaLinkedin, FaGithub, FaFacebook, FaInstagram } from 'react-icons/fa'

const footerLinks = [
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
]

const socialIcons = [
  { Icon: FaTwitter, label: 'Twitter' },
  { Icon: FaLinkedin, label: 'LinkedIn' },
  { Icon: FaGithub, label: 'GitHub' },
  { Icon: FaFacebook, label: 'Facebook' },
  { Icon: FaInstagram, label: 'Instagram' },
]

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/70 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <p className="text-sm text-slate-500">© {year} SGIP Platform. All rights reserved.</p>

        <div className="flex flex-wrap items-center gap-5">
          {footerLinks.map((link) => (
            <Link key={link.label} to={link.href} className="text-sm text-slate-600 hover:text-slate-950">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {socialIcons.map(({ Icon, label }) => (
            <span
              key={label}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-700"
              aria-label={label}
            >
              <Icon className="h-4 w-4" />
            </span>
          ))}
        </div>
      </div>
    </footer>
  )
}