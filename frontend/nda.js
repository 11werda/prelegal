/*
 * Mutual NDA renderer (PL-3).
 *
 * Builds the Common Paper Mutual NDA (Cover Page + Standard Terms) as an HTML
 * string from the user's form data. Text mirrors templates/Mutual-NDA-coverpage.md
 * and templates/Mutual-NDA.md. Dependency-free: works as a browser <script> and
 * under Node (`node --test`).
 */
(function (root) {
  "use strict";

  const DEFAULTS = {
    purpose: "Evaluating whether to enter into a business relationship with the other party.",
    effectiveDate: "", // filled with today's date by the page
    mndaTermType: "years", // "years" | "until-terminated"
    mndaTermYears: 1,
    confTermType: "years", // "years" | "perpetual"
    confTermYears: 1,
    governingLaw: "",
    jurisdiction: "",
    modifications: "",
    party1: { name: "", title: "", company: "", address: "" },
    party2: { name: "", title: "", company: "", address: "" },
  };

  // Standard Terms (Version 1.1). {{Field}} marks a reference to the Cover Page.
  const STANDARD_TERMS = [
    ["Introduction", "This Mutual Non-Disclosure Agreement (which incorporates these Standard Terms and the Cover Page (defined below)) (“<strong>MNDA</strong>”) allows each party (“<strong>Disclosing Party</strong>”) to disclose or make available information in connection with the {{Purpose}} which (1) the Disclosing Party identifies to the receiving party (“<strong>Receiving Party</strong>”) as “confidential”, “proprietary”, or the like or (2) should be reasonably understood as confidential or proprietary due to its nature and the circumstances of its disclosure (“<strong>Confidential Information</strong>”). Each party’s Confidential Information also includes the existence and status of the parties’ discussions and information on the Cover Page. Confidential Information includes technical or business information, product designs or roadmaps, requirements, pricing, security and compliance documentation, technology, inventions and know-how. To use this MNDA, the parties must complete and sign a cover page incorporating these Standard Terms (“<strong>Cover Page</strong>”). Each party is identified on the Cover Page and capitalized terms have the meanings given herein or on the Cover Page."],
    ["Use and Protection of Confidential Information", "The Receiving Party shall: (a) use Confidential Information solely for the {{Purpose}}; (b) not disclose Confidential Information to third parties without the Disclosing Party’s prior written approval, except that the Receiving Party may disclose Confidential Information to its employees, agents, advisors, contractors and other representatives having a reasonable need to know for the {{Purpose}}, provided these representatives are bound by confidentiality obligations no less protective of the Disclosing Party than the applicable terms in this MNDA and the Receiving Party remains responsible for their compliance with this MNDA; and (c) protect Confidential Information using at least the same protections the Receiving Party uses for its own similar information but no less than a reasonable standard of care."],
    ["Exceptions", "The Receiving Party’s obligations in this MNDA do not apply to information that it can demonstrate: (a) is or becomes publicly available through no fault of the Receiving Party; (b) it rightfully knew or possessed prior to receipt from the Disclosing Party without confidentiality restrictions; (c) it rightfully obtained from a third party without confidentiality restrictions; or (d) it independently developed without using or referencing the Confidential Information."],
    ["Disclosures Required by Law", "The Receiving Party may disclose Confidential Information to the extent required by law, regulation or regulatory authority, subpoena or court order, provided (to the extent legally permitted) it provides the Disclosing Party reasonable advance notice of the required disclosure and reasonably cooperates, at the Disclosing Party’s expense, with the Disclosing Party’s efforts to obtain confidential treatment for the Confidential Information."],
    ["Term and Termination", "This MNDA commences on the {{Effective Date}} and expires at the end of the {{MNDA Term}}. Either party may terminate this MNDA for any or no reason upon written notice to the other party. The Receiving Party’s obligations relating to Confidential Information will survive for the {{Term of Confidentiality}}, despite any expiration or termination of this MNDA."],
    ["Return or Destruction of Confidential Information", "Upon expiration or termination of this MNDA or upon the Disclosing Party’s earlier request, the Receiving Party will: (a) cease using Confidential Information; (b) promptly after the Disclosing Party’s written request, destroy all Confidential Information in the Receiving Party’s possession or control or return it to the Disclosing Party; and (c) if requested by the Disclosing Party, confirm its compliance with these obligations in writing. As an exception to subsection (b), the Receiving Party may retain Confidential Information in accordance with its standard backup or record retention policies or as required by law, but the terms of this MNDA will continue to apply to the retained Confidential Information."],
    ["Proprietary Rights", "The Disclosing Party retains all of its intellectual property and other rights in its Confidential Information and its disclosure to the Receiving Party grants no license under such rights."],
    ["Disclaimer", "ALL CONFIDENTIAL INFORMATION IS PROVIDED “AS IS”, WITH ALL FAULTS, AND WITHOUT WARRANTIES, INCLUDING THE IMPLIED WARRANTIES OF TITLE, MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE."],
    ["Governing Law and Jurisdiction", "This MNDA and all matters relating hereto are governed by, and construed in accordance with, the laws of the State of {{Governing Law}}, without regard to the conflict of laws provisions of such {{Governing Law}}. Any legal suit, action, or proceeding relating to this MNDA must be instituted in the federal or state courts located in {{Jurisdiction}}. Each party irrevocably submits to the exclusive jurisdiction of such {{Jurisdiction}} in any such suit, action, or proceeding."],
    ["Equitable Relief", "A breach of this MNDA may cause irreparable harm for which monetary damages are an insufficient remedy. Upon a breach of this MNDA, the Disclosing Party is entitled to seek appropriate equitable relief, including an injunction, in addition to its other remedies."],
    ["General", "Neither party has an obligation under this MNDA to disclose Confidential Information to the other or proceed with any proposed transaction. Neither party may assign this MNDA without the prior written consent of the other party, except that either party may assign this MNDA in connection with a merger, reorganization, acquisition or other transfer of all or substantially all its assets or voting securities. Any assignment in violation of this Section is null and void. This MNDA will bind and inure to the benefit of each party’s permitted successors and assigns. Waivers must be signed by the waiving party’s authorized representative and cannot be implied from conduct. If any provision of this MNDA is held unenforceable, it will be limited to the minimum extent necessary so the rest of this MNDA remains in effect. This MNDA (including the Cover Page) constitutes the entire agreement of the parties with respect to its subject matter, and supersedes all prior and contemporaneous understandings, agreements, representations, and warranties, whether written or oral, regarding such subject matter. This MNDA may only be amended, modified, waived, or supplemented by an agreement in writing signed by both parties. Notices, requests and approvals under this MNDA must be sent in writing to the email or postal addresses on the Cover Page and are deemed delivered on receipt. This MNDA may be executed in counterparts, including electronic copies, each of which is deemed an original and which together form the same agreement."],
  ];

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** User value, escaped; blank values render as a visible [Placeholder]. */
  function field(value, placeholder) {
    const text = String(value ?? "").trim();
    return text
      ? `<span class="filled">${escapeHtml(text)}</span>`
      : `<span class="blank">[${escapeHtml(placeholder)}]</span>`;
  }

  function years(n) {
    const count = Number(n) > 0 ? Number(n) : 1;
    return `${count} year${count === 1 ? "" : "s"}`;
  }

  function formatDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
    });
  }

  function checkbox(checked, label) {
    return `<li><span class="box">${checked ? "☒" : "☐"}</span> ${label}</li>`;
  }

  function renderCoverPage(d) {
    const mndaYears = d.mndaTermType === "years";
    const confYears = d.confTermType === "years";
    const partyRow = (label, key, placeholder) =>
      `<tr><th>${label}</th><td>${field(d.party1[key], placeholder)}</td><td>${field(d.party2[key], placeholder)}</td></tr>`;

    return `
      <h1>Mutual Non-Disclosure Agreement</h1>
      <h2>Using this Mutual Non-Disclosure Agreement</h2>
      <p>This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“<strong>Cover Page</strong>”) and (2) the Common Paper Mutual NDA Standard Terms Version 1.0 (“<strong>Standard Terms</strong>”) identical to those posted at <a href="https://commonpaper.com/standards/mutual-nda/1.0">commonpaper.com/standards/mutual-nda/1.0</a>. Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.</p>

      <h3>Purpose</h3>
      <p class="hint">How Confidential Information may be used</p>
      <p>${field(d.purpose, "Purpose")}</p>

      <h3>Effective Date</h3>
      <p>${field(formatDate(d.effectiveDate), "Effective Date")}</p>

      <h3>MNDA Term</h3>
      <p class="hint">The length of this MNDA</p>
      <ul class="checks">
        ${checkbox(mndaYears, `Expires ${mndaYears ? field(years(d.mndaTermYears)) : "[1 year(s)]"} from Effective Date.`)}
        ${checkbox(!mndaYears, "Continues until terminated in accordance with the terms of the MNDA.")}
      </ul>

      <h3>Term of Confidentiality</h3>
      <p class="hint">How long Confidential Information is protected</p>
      <ul class="checks">
        ${checkbox(confYears, `${confYears ? field(years(d.confTermYears)) : "[1 year(s)]"} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`)}
        ${checkbox(!confYears, "In perpetuity.")}
      </ul>

      <h3>Governing Law &amp; Jurisdiction</h3>
      <p>Governing Law: ${field(d.governingLaw, "Governing Law")}</p>
      <p>Jurisdiction: ${field(d.jurisdiction, "Jurisdiction")}</p>

      <h3>MNDA Modifications</h3>
      <p>${String(d.modifications || "").trim() ? field(d.modifications) : "None."}</p>

      <p>By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.</p>

      <table class="signatures">
        <thead><tr><th></th><th>PARTY 1</th><th>PARTY 2</th></tr></thead>
        <tbody>
          <tr><th>Signature</th><td></td><td></td></tr>
          ${partyRow("Print Name", "name", "Name")}
          ${partyRow("Title", "title", "Title")}
          ${partyRow("Company", "company", "Company")}
          ${partyRow("Notice Address", "address", "Email or postal address")}
          <tr><th>Date</th><td></td><td></td></tr>
        </tbody>
      </table>
      <p class="license">Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>`;
  }

  function renderStandardTerms(d) {
    // Short location values are substituted inline so the clause reads naturally;
    // other references (Purpose, Effective Date, ...) stay as defined terms that
    // point back to the Cover Page, as in the original template.
    const inline = {
      "Governing Law": field(d.governingLaw, "Governing Law"),
      "Jurisdiction": field(d.jurisdiction, "Jurisdiction"),
    };
    const clauses = STANDARD_TERMS.map(([title, text]) => {
      const body = text.replace(/\{\{([^}]+)\}\}/g, (_, name) =>
        inline[name] ?? `<span class="ref">${name}</span>`);
      return `<li><strong>${title}</strong>. ${body}</li>`;
    }).join("\n");

    return `
      <h2 class="page-break">Standard Terms</h2>
      <ol class="terms">${clauses}</ol>
      <p class="license">Common Paper Mutual Non-Disclosure Agreement <a href="https://commonpaper.com/standards/mutual-nda/1.1/">Version 1.1</a> free to use under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>`;
  }

  /** Full NDA document as an HTML string. Missing fields fall back to DEFAULTS. */
  function renderNda(data) {
    const d = {
      ...DEFAULTS,
      ...data,
      party1: { ...DEFAULTS.party1, ...(data && data.party1) },
      party2: { ...DEFAULTS.party2, ...(data && data.party2) },
    };
    return renderCoverPage(d) + renderStandardTerms(d);
  }

  const api = { DEFAULTS, renderNda, escapeHtml, formatDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Nda = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
