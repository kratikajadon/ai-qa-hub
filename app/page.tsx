"use client";

import { ReactNode, useState } from "react";

const agents = [
  {
    id: "qa",
    emoji: "🧪",
    name: "QA Analyst",
    description: "Functional, negative, edge and regression coverage",
  },
  {
    id: "developer",
    emoji: "👨‍💻",
    name: "Developer",
    description: "Technical flows, API, data and integration risks",
  },
  {
    id: "automation",
    emoji: "🤖",
    name: "Automation",
    description: "Automation feasibility and Playwright scenarios",
  },
  {
    id: "security",
    emoji: "🔐",
    name: "Security",
    description: "Authorization, permissions and security risks",
  },
  {
    id: "product",
    emoji: "📦",
    name: "Product",
    description: "Business rules, acceptance criteria and UX gaps",
  },
  {
    id: "performance",
    emoji: "⚡",
    name: "Performance",
    description: "Scale, concurrency and performance scenarios",
  },
];

const knowledgeItems = [
  {
    emoji: "📐",
    title: "Business Rules",
    description: "Rules and product behaviour relevant to this feature",
  },
  {
    emoji: "🐞",
    title: "Historical Bugs",
    description: "Past defects and recurring failure patterns",
  },
  {
    emoji: "📋",
    title: "Approved Test Cases",
    description: "Existing QA coverage approved by the team",
  },
  {
    emoji: "🔄",
    title: "Regression Knowledge",
    description: "Areas commonly impacted by similar changes",
  },
  {
    emoji: "🖼️",
    title: "Visual Knowledge",
    description: "Screenshots and UI behaviour from the product",
  },
  {
    emoji: "👥",
    title: "Roles & Permissions",
    description: "Access levels and user-specific behaviour",
  },
];

const workflowSteps = [
  {
    number: "01",
    title: "Context",
    description: "Feature information",
  },
  {
    number: "02",
    title: "References",
    description: "Supporting evidence",
  },
  {
    number: "03",
    title: "Knowledge",
    description: "Product intelligence",
  },
  {
    number: "04",
    title: "AI Team",
    description: "Choose reviewers",
  },
  {
    number: "05",
    title: "Generate",
    description: "Build test suite",
  },
];

export default function CreateTestSuitePage() {
  const [featureName, setFeatureName] = useState("");
  const [moduleName, setModuleName] = useState("");
  const [context, setContext] = useState("");

  const [analyzed, setAnalyzed] = useState(false);
  const [selectedAgents, setSelectedAgents] = useState<string[]>([
    "qa",
    "developer",
    "automation",
  ]);

  const [strategy, setStrategy] = useState<"single" | "multi">("multi");

  const [transcript, setTranscript] = useState("");

  const toggleAgent = (id: string) => {
    setSelectedAgents((current) =>
      current.includes(id)
        ? current.filter((agent) => agent !== id)
        : [...current, id]
    );
  };

  const analyzeContext = () => {
    setAnalyzed(true);
  };

  const generateSuite = () => {
    alert("🚀 AI Review Pipeline coming next!");
  };

  return (
    <div className="qa-app">
      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside className="qa-sidebar">
        <div className="brand">
          <div className="brand-mark">✦</div>

          <div>
            <div className="brand-name">AI QA HUB</div>
            <div className="brand-subtitle">Quality Engineering</div>
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">WORKSPACE</div>

          <SidebarItem emoji="⌂" label="Dashboard" />
          <SidebarItem
            emoji="✦"
            label="Create Test Suite"
            active
          />
          <SidebarItem emoji="▤" label="Test Suites" />
          <SidebarItem emoji="◷" label="Test History" />
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">PRODUCT INTELLIGENCE</div>

          <SidebarItem emoji="🧠" label="Product Knowledge" />
          <SidebarItem emoji="📐" label="Business Rules" />
          <SidebarItem emoji="🐞" label="Historical Bugs" />
          <SidebarItem emoji="🖼️" label="Screenshots" />
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">AI ENGINE</div>

          <SidebarItem emoji="🤖" label="Agent Library" />
          <SidebarItem emoji="⚙️" label="AI Configuration" />
        </div>

        <div className="sidebar-section sidebar-bottom">
          <div className="sidebar-label">SYSTEM</div>
          <SidebarItem emoji="⚙" label="Settings" />
        </div>

        <div className="sidebar-footer">
          <div className="engine-status">
            <span className="status-dot" />
            <span>AI Engine Ready</span>
          </div>

          <div className="version">
            Prototype v0.1
          </div>
        </div>
      </aside>

      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="qa-main">
        {/* Header */}

        <header className="page-header">
  <div>
    <div className="breadcrumb">
      Test Engineering <span>/</span> Create Test Suite
    </div>

    <h1>Create Test Suite</h1>

    <p>
      Give AI the feature context, product evidence and knowledge.
      Let your AI QA team build the coverage.
    </p>
  </div>

  <div className="header-actions">

    {/* AI ENGINE STATUS */}
    <div className="header-badge">
      <span className="status-dot" />
      AI Engine Ready
    </div>

    {/* USER PROFILE */}
    <button className="profile-button">
      <div className="profile-avatar">
        KJ
      </div>

      <div className="profile-info">
        <div className="profile-name">
          Kratika Jadon
        </div>

        <div className="profile-role">
          QA Engineer
        </div>
      </div>

      <span className="profile-chevron">
        ▾
      </span>
    </button>

  </div>
</header>
       

        {/* =====================================================
            PROGRESS
        ===================================================== */}

        <div className="workflow-card">
          {workflowSteps.map((step, index) => (
            <div className="workflow-step-wrapper" key={step.number}>
              <div
                className={`workflow-step ${
                  index === 0 ? "workflow-active" : ""
                }`}
              >
                <div className="workflow-number">
                  {step.number}
                </div>

                <div>
                  <div className="workflow-title">
                    {step.title}
                  </div>

                  <div className="workflow-description">
                    {step.description}
                  </div>
                </div>
              </div>

              {index < workflowSteps.length - 1 && (
                <div className="workflow-line" />
              )}
            </div>
          ))}
        </div>

        {/* =====================================================
            FEATURE CONTEXT
        ===================================================== */}

        <Section
          emoji="🎯"
          title="Feature Context"
          subtitle="Start with the feature you want to test."
        >
          <div className="input-grid">
            <Field label="Feature Name" required>
              <input
                className="qa-input"
                value={featureName}
                onChange={(event) =>
                  setFeatureName(event.target.value)
                }
                placeholder="e.g. Save & Submit validation"
              />
            </Field>

            <Field label="Module">
              <input
                className="qa-input"
                value={moduleName}
                onChange={(event) =>
                  setModuleName(event.target.value)
                }
                placeholder="e.g. My Skills & Competencies"
              />
            </Field>
          </div>

          <Field
            label="Feature / Requirement Context"
            required
            hint="Describe what the feature does, what changed and anything QA should know."
          >
            <textarea
              className="qa-textarea"
              value={context}
              onChange={(event) =>
                setContext(event.target.value)
              }
              placeholder={`Describe the feature here...

Example:

Users can save their information and submit it for approval.
All mandatory fields must be completed before submission.
If a mandatory field is incomplete in another tab, the user
should be taken to that tab and the field should be highlighted.`}
            />
          </Field>

          <div className="context-actions">
            <div className="context-tip">
              💡 The more context you provide, the better AI can
              identify hidden scenarios.
            </div>

            <button
              className="secondary-button"
              onClick={analyzeContext}
            >
              ✨ Analyze Context
            </button>
          </div>
        </Section>

        {/* =====================================================
            ANALYSIS
        ===================================================== */}

        {analyzed && (
          <Section
            emoji="🔎"
            title="AI Understanding"
            subtitle="AI has analyzed the information provided so far."
          >
            <div className="metrics-grid">
              <Metric
                value="4"
                label="Workflow Paths"
                emoji="🔀"
              />

              <Metric
                value="7"
                label="Business Rules"
                emoji="📐"
              />

              <Metric
                value="6"
                label="Risk Areas"
                emoji="⚠️"
              />

              <Metric
                value="3"
                label="Dependencies"
                emoji="🔗"
              />
            </div>

            <div className="analysis-grid">
              <div className="analysis-panel">
                <div className="panel-heading">
                  <span>⚠️</span>
                  <span>Potential Risk Areas</span>
                </div>

                <RiskItem text="Mandatory field validation" />
                <RiskItem text="Cross-tab navigation" />
                <RiskItem text="Unsaved data handling" />
                <RiskItem text="Permission-based behaviour" />
                <RiskItem text="API validation and error handling" />
                <RiskItem text="Regression impact on existing flows" />
              </div>

              <div className="analysis-panel">
                <div className="panel-heading">
                  <span>🎯</span>
                  <span>Expected Coverage</span>
                </div>

                <CoverageItem
                  label="Positive"
                  percentage="100%"
                />

                <CoverageItem
                  label="Negative"
                  percentage="92%"
                />

                <CoverageItem
                  label="Edge Cases"
                  percentage="88%"
                />

                <CoverageItem
                  label="Regression"
                  percentage="91%"
                />

                <CoverageItem
                  label="Automation"
                  percentage="84%"
                />
              </div>
            </div>
          </Section>
        )}

        {/* =====================================================
            REFERENCE MATERIAL
        ===================================================== */}

        <Section
          emoji="📎"
          title="Reference Material"
          subtitle="Add any product evidence that can help AI understand the feature."
        >
          <div className="reference-grid">
            <ReferenceCard
              emoji="🔗"
              title="Jira / PRD"
              description="Requirement, story, acceptance criteria or PRD"
              action="+ Add Jira / PRD"
            />

            <ReferenceCard
              emoji="📘"
              title="Confluence Doc"
              description="Feature documentation or related product knowledge"
              action="+ Add Confluence"
            />

            <ReferenceCard
              emoji="🖼️"
              title="UI Screenshots"
              description="Help AI understand the product visually"
              action="+ Add screenshots"
            />

            <ReferenceCard
              emoji="📋"
              title="Existing Test Cases"
              description="Reuse approved QA coverage and patterns"
              action="+ Add test cases"
            />

            <ReferenceCard
              emoji="📎"
              title="Others"
              description="Upload any other supporting document or file"
              action="+ Upload file"
            />

            <button
              className="reference-card"
              onClick={() =>
                document
                  .getElementById("transcript-input")
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
              }
            >
              <div className="reference-icon">🎙️</div>

              <div className="reference-title">
                Transcript
              </div>

              <div className="reference-description">
                Paste meeting, discussion or requirement transcript
              </div>

              <div className="reference-action">
                + Paste transcript
              </div>
            </button>
          </div>

          {/* Transcript */}

          <div
            id="transcript-input"
            className="transcript-box"
          >
            <div className="transcript-header">
              <div className="transcript-title-group">
                <div className="transcript-icon">
                  🎙️
                </div>

                <div>
                  <h3>Paste Transcript</h3>

                  <p>
                    Add conversations, grooming discussions,
                    demos, requirement walkthroughs or meeting
                    notes.
                  </p>
                </div>
              </div>

              <span className="optional-badge">
                Optional
              </span>
            </div>

            <textarea
              className="transcript-textarea"
              value={transcript}
              onChange={(event) =>
                setTranscript(event.target.value)
              }
              placeholder={`Paste your transcript here...

Example:

"During the discussion we decided that users should only
be able to submit the form when all mandatory fields are
completed.

If the user has an error in another tab, the application
should take them to that tab and highlight the incomplete
fields..."`}
            />

            <div className="transcript-footer">
              <span>
                💡 AI will extract requirements, decisions,
                assumptions and hidden scenarios.
              </span>

              <span>
                {transcript.length} characters
              </span>
            </div>
          </div>

          <div className="security-note">
            <span>🔒</span>

            <span>
              AI will distinguish between confirmed requirements,
              supporting information and assumptions.
            </span>
          </div>
        </Section>

        {/* =====================================================
            PRODUCT KNOWLEDGE
        ===================================================== */}

        <Section
          emoji="🧠"
          title="Product Knowledge"
          subtitle="AI can use existing product intelligence to improve coverage."
        >
          <div className="knowledge-grid">
            {knowledgeItems.map((item) => (
              <KnowledgeCard
                key={item.title}
                emoji={item.emoji}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>

          <div className="knowledge-footer">
            <div>
              <span className="knowledge-status-dot" />

              <strong>
                615 knowledge items available
              </strong>

              <span>
                &nbsp; • &nbsp; 18 relevant to this feature
              </span>
            </div>

            <button className="text-button">
              View relevant knowledge →
            </button>
          </div>
        </Section>

        {/* =====================================================
            AI TEAM
        ===================================================== */}

        <Section
          emoji="🤖"
          title="Choose Your AI Team"
          subtitle="Select the perspectives you want involved in generating and reviewing the suite."
        >
          <div className="agent-grid">
            {agents.map((agent) => {
              const selected = selectedAgents.includes(agent.id);

              return (
                <button
                  key={agent.id}
                  className={`agent-card ${
                    selected ? "agent-selected" : ""
                  }`}
                  onClick={() => toggleAgent(agent.id)}
                >
                  <div className="agent-top">
                    <div className="agent-emoji">
                      {agent.emoji}
                    </div>

                    <div
                      className={`agent-checkbox ${
                        selected
                          ? "agent-checkbox-selected"
                          : ""
                      }`}
                    >
                      {selected ? "✓" : ""}
                    </div>
                  </div>

                  <div className="agent-name">
                    {agent.name}
                  </div>

                  <div className="agent-description">
                    {agent.description}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Strategy */}

          <div className="strategy-section">
            <div className="strategy-heading">
              <div>
                <div className="strategy-title">
                  Generation Strategy
                </div>

                <div className="strategy-description">
                  Decide how the selected agents should work.
                </div>
              </div>
            </div>

            <div className="strategy-grid">
              <button
                className={`strategy-card ${
                  strategy === "single"
                    ? "strategy-selected"
                    : ""
                }`}
                onClick={() => setStrategy("single")}
              >
                <div className="strategy-icon">
                  🎯
                </div>

                <div>
                  <div className="strategy-card-title">
                    Single Agent
                  </div>

                  <div className="strategy-card-description">
                    One selected agent generates the initial
                    test suite.
                  </div>
                </div>

                <div className="strategy-radio">
                  {strategy === "single" ? "●" : "○"}
                </div>
              </button>

              <button
                className={`strategy-card ${
                  strategy === "multi"
                    ? "strategy-selected"
                    : ""
                }`}
                onClick={() => setStrategy("multi")}
              >
                <div className="strategy-icon">
                  🧩
                </div>

                <div>
                  <div className="strategy-card-title">
                    Multi-Agent Review
                  </div>

                  <div className="strategy-card-description">
                    Agents collaborate, challenge coverage
                    and identify gaps.
                  </div>
                </div>

                <div className="strategy-radio">
                  {strategy === "multi" ? "●" : "○"}
                </div>
              </button>
            </div>
          </div>
        </Section>

        {/* =====================================================
            GENERATE
        ===================================================== */}

        <div className="generate-card">
          <div className="generate-content">
            <div className="generate-icon">
              ✨
            </div>

            <div>
              <h2>Ready to build your test suite?</h2>

              <p>
                AI will analyze your context, product knowledge
                and selected perspectives before creating the
                initial test suite.
              </p>

              <div className="generate-meta">
                <span>
                  🤖 {selectedAgents.length} AI agents selected
                </span>

                <span>•</span>

                <span>
                  🧠 Product knowledge enabled
                </span>

                <span>•</span>

                <span>
                  📎 Reference material enabled
                </span>
              </div>
            </div>
          </div>

          <button
            className="generate-button"
            onClick={generateSuite}
          >
            Generate Test Suite
            <span>→</span>
          </button>
        </div>

        <div className="page-footer-note">
          🔍 After generation, AI reviewers will challenge the
          suite before the Final Reviewer produces the final
          QA-ready test cases.
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   SIDEBAR ITEM
============================================================ */

function SidebarItem({
  emoji,
  label,
  active = false,
}: {
  emoji: string;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      className={`sidebar-item ${
        active ? "sidebar-item-active" : ""
      }`}
    >
      <span className="sidebar-item-icon">
        {emoji}
      </span>

      <span>{label}</span>

      {active && <span className="sidebar-active-dot" />}
    </button>
  );
}

/* ============================================================
   SECTION
============================================================ */

function Section({
  emoji,
  title,
  subtitle,
  children,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="qa-section">
      <div className="section-header">
        <div className="section-heading">
          <div className="section-emoji">
            {emoji}
          </div>

          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="section-body">
        {children}
      </div>
    </section>
  );
}

/* ============================================================
   FIELD
============================================================ */

function Field({
  label,
  required = false,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <div className="field-header">
        <label>
          {label}

          {required && (
            <span className="required">*</span>
          )}
        </label>

        {hint && (
          <span className="field-hint">
            {hint}
          </span>
        )}
      </div>

      {children}
    </div>
  );
}

/* ============================================================
   REFERENCE CARD
============================================================ */

function ReferenceCard({
  emoji,
  title,
  description,
  action,
}: {
  emoji: string;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <button className="reference-card">
      <div className="reference-icon">
        {emoji}
      </div>

      <div className="reference-title">
        {title}
      </div>

      <div className="reference-description">
        {description}
      </div>

      <div className="reference-action">
        {action}
      </div>
    </button>
  );
}

/* ============================================================
   KNOWLEDGE CARD
============================================================ */

function KnowledgeCard({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  return (
    <div className="knowledge-card">
      <div className="knowledge-icon">
        {emoji}
      </div>

      <div className="knowledge-card-content">
        <div className="knowledge-card-title">
          {title}
        </div>

        <div className="knowledge-card-description">
          {description}
        </div>
      </div>

      <div className="knowledge-arrow">
        →
      </div>
    </div>
  );
}

/* ============================================================
   METRIC
============================================================ */

function Metric({
  emoji,
  value,
  label,
}: {
  emoji: string;
  value: string;
  label: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-icon">
        {emoji}
      </div>

      <div className="metric-value">
        {value}
      </div>

      <div className="metric-label">
        {label}
      </div>
    </div>
  );
}

/* ============================================================
   RISK ITEM
============================================================ */

function RiskItem({
  text,
}: {
  text: string;
}) {
  return (
    <div className="risk-item">
      <span className="risk-dot" />
      <span>{text}</span>
    </div>
  );
}

/* ============================================================
   COVERAGE ITEM
============================================================ */

function CoverageItem({
  label,
  percentage,
}: {
  label: string;
  percentage: string;
}) {
  return (
    <div className="coverage-item">
      <div className="coverage-header">
        <span>{label}</span>
        <strong>{percentage}</strong>
      </div>

      <div className="coverage-track">
        <div
          className="coverage-fill"
          style={{
            width: percentage,
          }}
        />
      </div>
    </div>
  );
}