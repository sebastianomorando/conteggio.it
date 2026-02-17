import { useLocation } from "preact-iso";

interface NavItemProps {
  href: string;
  label: string;
}

const NavItem = ({ href, label }: NavItemProps) => {
  const { path } = useLocation();
  const active = path === href;

  return (
    <a class={active ? "nav-link active" : "nav-link"} href={href}>
      {label}
    </a>
  );
};

export default NavItem;
