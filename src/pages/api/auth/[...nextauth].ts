import NextAuth from "next-auth";
import { authOptions } from "../../../lib/auth-config";

const handler = (req: any, res: any) => NextAuth(req, res, authOptions);
export default handler;