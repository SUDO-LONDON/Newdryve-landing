# Newdryve landing and portals — coding guide

## School portal roles: an admin covers an operator

In the school portal (`app/organisations`, `components/organisations`), whatever an operator can see or do, the
school's admin can too. Never the other way round: an admin has more. When you give operators a page, a control or
an API route, give it to admins in the same change, and put it in the admin's menu (`NAV` in
`components/organisations/PortalShell.tsx`) when it is in the operator's (`OPERATOR_NAV`). The one exception the
owner named is WhatsApp: an operator links their own number; an admin does not.
