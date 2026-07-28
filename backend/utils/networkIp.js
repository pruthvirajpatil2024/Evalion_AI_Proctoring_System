import os from "os";

// Picking "the first non-internal IPv4 interface" is unreliable on dev machines with
// VirtualBox/Docker/Hyper-V/WSL/VPNs installed, since those add virtual adapters that
// often get enumerated before the real WiFi/Ethernet one and aren't reachable from
// other devices. Score candidates instead: prefer Wi-Fi-named adapters, avoid known
// virtual-adapter IP ranges (VirtualBox host-only defaults to 192.168.56.0/24, Docker
// and Hyper-V commonly use 172.16.0.0/12).
const WIFI_NAME_PATTERN = /wi-?fi|wlan|wireless/i;
const VIRTUAL_ADAPTER_NAME_PATTERN = /virtualbox|vmware|hyper-v|vethernet|docker|wsl|loopback|tailscale|zerotier|tap-|ppp|virtual/i;
const VIRTUAL_ADAPTER_IP_PATTERN = /^192\.168\.56\.\d{1,3}$|^192\.168\.99\.\d{1,3}$|^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/;

const scoreNetworkInterface = ({ name, address }) => {
  if (WIFI_NAME_PATTERN.test(name)) return 0; // most likely the real, phone-reachable network
  if (VIRTUAL_ADAPTER_NAME_PATTERN.test(name) || VIRTUAL_ADAPTER_IP_PATTERN.test(address)) return 2; // VirtualBox/Docker/etc
  return 1; // regular Ethernet or unrecognized - plausible but not preferred over Wi-Fi
};

// Best-effort guess at the LAN IP a phone on the same WiFi could use to reach
// this machine - used both by the QR-pairing endpoint and by the dev HTTPS
// cert generator (so the cert's SAN matches the address phones actually hit).
export const getLikelyLanIp = () => {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const iface of addrs) {
      if (iface.family === "IPv4" && !iface.internal) {
        candidates.push({ name, address: iface.address });
      }
    }
  }

  candidates.sort((a, b) => scoreNetworkInterface(a) - scoreNetworkInterface(b));

  return candidates[0] ? candidates[0].address : "localhost";
};
