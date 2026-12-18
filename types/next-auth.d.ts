import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      /** Shows the Admin pages. The admin APIs check again themselves. */
      isAdmin: boolean;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    /** The email is proven to belong to this person */
    verified?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    email: string;
    name: string;
    verified?: boolean;
  }
}
