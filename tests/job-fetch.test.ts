/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from "vitest";
import { assertPublicUrl, isPrivateIp } from "@/lib/ai/tailor/ssrf";
import { extractJob, htmlToText } from "@/lib/ai/tailor/html";
import { fetchJobPage, JobFetchError } from "@/lib/ai/tailor/job-fetch";
import { JOB_HTML, publicResolver } from "./fixtures";

describe("SSRF protection", () => {
  it.each([
    "10.0.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "192.168.1.5",
    "172.20.0.1",
    "::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "100.64.0.1",
  ])("blocks %s", (ip) => expect(isPrivateIp(ip)).toBe(true));
  it("allows a public IP", () => expect(isPrivateIp("93.184.216.34")).toBe(false));
  it("rejects unsafe schemes and hosts", async () => {
    for (const url of [
      "file:///etc/passwd",
      "ftp://x.com",
      "http://localhost/x",
      "http://169.254.169.254/latest",
      "https://u:p@x.com",
      "not a url",
      "http://[::1]/",
    ]) {
      await expect(assertPublicUrl(url, publicResolver)).rejects.toThrow();
    }
  });
  it("rejects a host resolving to a private IP", async () => {
    await expect(assertPublicUrl("https://evil.com", async () => ["10.1.1.1"])).rejects.toThrow();
  });
  it("accepts a public host", async () => {
    const url = await assertPublicUrl("https://jobs.example.com/a", publicResolver);
    expect(url.hostname).toBe("jobs.example.com");
  });
});

describe("job HTML extraction", () => {
  it("strips scripts and navigation and decodes entities", () => {
    const text = htmlToText(JOB_HTML);
    expect(text).toContain("REST & GraphQL");
    expect(text).not.toContain("evil()");
    expect(text).not.toContain("menu");
  });
  it("prefers JobPosting JSON-LD", () => {
    const html =
      '<title>x</title><script type="application/ld+json">{"@graph":[{"@type":"JobPosting","title":"SRE","hiringOrganization":{"name":"Acme"},"description":"<p>Run &amp; scale systems</p>"}]}</script>';
    const job = extractJob(html);
    expect(job.title).toBe("SRE");
    expect(job.text).toContain("Company: Acme");
    expect(job.text).toContain("Run & scale systems");
  });
});

const page =
  (body: string, init: ResponseInit = {}) =>
  async () =>
    new Response(body, { status: 200, headers: { "content-type": "text/html" }, ...init });

describe("fetchJobPage", () => {
  it("fetches and extracts a public page", async () => {
    const job = await fetchJobPage("https://jobs.example.com/1", {
      fetchImpl: page(JOB_HTML) as any,
      resolve: publicResolver,
    });
    expect(job.title).toBe("Backend Engineer");
    expect(job.text).toContain("NestJS");
  });
  it("blocks redirects to private addresses", async () => {
    const fetchImpl = (async () =>
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/" },
      })) as any;
    await expect(
      fetchJobPage("https://jobs.example.com/1", { fetchImpl, resolve: publicResolver }),
    ).rejects.toMatchObject({ code: "UNSAFE_URL" });
  });
  it("follows safe redirects", async () => {
    let requests = 0;
    const fetchImpl = (async () =>
      requests++ === 0
        ? new Response(null, { status: 301, headers: { location: "/final" } })
        : new Response(JOB_HTML, { headers: { "content-type": "text/html" } })) as any;
    const job = await fetchJobPage("https://jobs.example.com/1", {
      fetchImpl,
      resolve: publicResolver,
    });
    expect(job.title).toBe("Backend Engineer");
  });
  it("rejects oversized, non-HTML, short pages and redirect loops", async () => {
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("x".repeat(5000)) as any,
        resolve: publicResolver,
        maxBytes: 1000,
      }),
    ).rejects.toMatchObject({ code: "TOO_LARGE" });
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("{}", { headers: { "content-type": "application/json" } }) as any,
        resolve: publicResolver,
      }),
    ).rejects.toBeInstanceOf(JobFetchError);
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("<p>Please log in</p>") as any,
        resolve: publicResolver,
      }),
    ).rejects.toMatchObject({ code: "UNREADABLE" });
    const loop = (async () =>
      new Response(null, { status: 302, headers: { location: "https://a.com/" } })) as any;
    await expect(
      fetchJobPage("https://a.com/", { fetchImpl: loop, resolve: publicResolver }),
    ).rejects.toMatchObject({ code: "UNREADABLE" });
  });
});
