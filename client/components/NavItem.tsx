import { useLocation } from "preact-iso";

interface NavItemProps {
  href: string;
  label: string;
}

const NavItem = ({ href, label }: NavItemProps) => {
  const { path } = useLocation();
  const active = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

  return (
    <a class={active ? "nav-link active" : "nav-link"} href={href}>
      {label}
    </a>
  );
};

export default NavItem;
