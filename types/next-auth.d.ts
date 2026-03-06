import NextAuth from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      nickname: string
      profileColor: string
    }
  }

  interface User {
    id: string
    email: string
    name: string
    nickname: string
    profileColor: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    nickname: string
    profileColor: string
  }
}
