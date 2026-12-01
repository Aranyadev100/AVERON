import mongoose from "mongoose";
import dns from "node:dns";
import { isIP } from "node:net";

const connectDB = async () => {
    const dnsServers = process.env.MONGODB_DNS_SERVERS
        ?.split(",")
        .map((server) => server.trim())
        .filter(Boolean);

    if (dnsServers?.length) {
        if (dnsServers.some((server) => !isIP(server))) {
            throw new Error("MONGODB_DNS_SERVERS must contain comma-separated DNS server IP addresses");
        }
        dns.setServers(dnsServers);
    }

    mongoose.connection.once("connected", () => {
        console.log("Database connected");
    });

    await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 10000,
    });
}

export default connectDB;
