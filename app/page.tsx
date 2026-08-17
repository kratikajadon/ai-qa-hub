"use client";

import { ReactNode, useState } from "react";

type Agent = {
  id: string;
  emoji: string;
  name: string;
  description: string;
};

const agents: Agent[] = [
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
    description: "API, data, integration and technical risks",
  },
  {
    id: "automation",
    emoji: "🤖",
    name: "Automation",
    description: "Automation feasibility and Playwright coverage",
  },
  {
    id: "security",
    emoji: "🔐",
    name: "Security",
    description: "Permissions, authorization and security scenarios",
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
    description: "Concurrency, scale and performance risks",
  },
];

const knowledgeItems = [
  {
    emoji: "📐",
    title: "Business Rules",
    description: "Product rules and expected behaviour",
  },
  {
    emoji: "🐞",
    title: "Historical Bugs",
    description: "Past defects and recurring failure patterns",
  },
  {
    emoji: "📋",
    title: "Approved Test Cases",
    description: "Existing QA coverage approved by your team",
  },
  {
    emoji: "🔄",
    title: "Regression Knowledge",
    description: "Areas commonly impacted by similar changes",
  },
  {
    emoji: "🖼️",
    title: "Visual Knowledge",
    description: "Product screenshots and UI behaviour",
  },
  {
    emoji: "👥",
    title: "Roles & Permissions",
    description: "Access and role-specific behaviour",
  },
];

export default function CreateTestSuitePage() {
  const [featureName, setFeatureName] = useState("");
  const [moduleName, setModuleName] = useState("");
  const [context, setContext] = useState("");
  const [transcript, setTranscript] = useState("");

  const [selectedAgents, setSelectedAgents] = useState<string[]>([
    "qa",
    "developer",
    "automation",
  ]);

  const [analyzed, setAnalyzed] = useState(false);
  const [strategy, setStrategy] = useState<"single" | "multi">("multi");

  const toggleAgent = (id: string) => {
    setSelectedAgents((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const analyzeContext = () => {
    setAnalyzed(true);

    setTimeout(() => {
      document
        .getElementById("ai-understanding")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  };

  const generateTestSuite = () => {
    alert(
      `🚀 Starting AI review pipeline with ${selectedAgents.length} agents`
    );
  };

  return (
    <div className="qa-app">
      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside className="qa-sidebar">
        <div className="brand">
          <div className="brand-logo">
            ✦
          </div>

          <div>
            <div className="brand-title">
              AI QA Hub
            </div>

            <div className="brand-subtitle">
              Quality Engineering
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <SidebarGroup title="WORKSPACE">
            <SidebarItem emoji="⌂" label="Dashboard" />
            <SidebarItem
              emoji="✦"
              label="Create Test Suite"
              active
            />
            <SidebarItem emoji="▤" label="Test Suites" />
            <SidebarItem emoji="◷" label="Test History" />
          </SidebarGroup>

          <SidebarGroup title="PRODUCT INTELLIGENCE">
            <SidebarItem emoji="🧠" label="Product Knowledge" />
            <SidebarItem emoji="📐" label="Business Rules" />
            <SidebarItem emoji="🐞" label="Historical Bugs" />
            <SidebarItem emoji="🖼️" label="Screenshots" />
          </SidebarGroup>

          <SidebarGroup title="AI ENGINE">
            <SidebarItem emoji="🤖" label="Agent Library" />
            <SidebarItem emoji="⚙️" label="AI Configuration" />
          </SidebarGroup>

          <SidebarGroup title="SYSTEM">
            <SidebarItem emoji="⚙" label="Settings" />
          </SidebarGroup>
        </nav>

        <div className="sidebar-bottom">
          <div className="engine-card">
            <div className="engine-indicator" />

            <div>
              <div className="engine-title">
                AI Engine Ready
              </div>

              <div className="engine-version">
                Version 0.1.0
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

     <main className="qa-main">
  {/* HEADER */}

  <header className="page-header">
    <div>
      <div className="breadcrumb">
        Test Engineering
        <span>/</span>
        Create Test Suite
      </div>

      <h1>Create Test Suite</h1>

      <p>
        Give AI the feature context, product evidence and
        knowledge. Let your AI QA team build the coverage.
      </p>
    </div>

    <div className="header-actions">
      {/* AI ENGINE STATUS */}

      <div className="engine-ready">
        <span />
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

        <div className="progress-card">
          <ProgressStep
            number="01"
            title="Context"
            description="Feature information"
            active
          />

          <ProgressLine />

          <ProgressStep
            number="02"
            title="References"
            description="Supporting evidence"
          />

          <ProgressLine />

          <ProgressStep
            number="03"
            title="Knowledge"
            description="Product intelligence"
          />

          <ProgressLine />

          <ProgressStep
            number="04"
            title="AI Team"
            description="Choose reviewers"
          />

          <ProgressLine />

          <ProgressStep
            number="05"
            title="Generate"
            description="Build test suite"
          />
        </div>

        {/* =====================================================
            FEATURE CONTEXT
        ===================================================== */}

        <Section
          id="feature-context"
          icon="🎯"
          title="Feature Context"
          description="Start with the feature you want to test."
        >
          <div className="form-grid">
            <Field
              label="Feature Name"
              required
              value={featureName}
              onChange={setFeatureName}
              placeholder="e.g. Save & Submit validation"
            />

            <Field
              label="Module"
              value={moduleName}
              onChange={setModuleName}
              placeholder="e.g. My Skills & Competencies"
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <label>
                Feature / Requirement Context
                <span className="required">*</span>
              </label>

              <span className="field-helper">
                Describe what the feature does, what changed and
                anything QA should know.
              </span>
            </div>

            <textarea
              className="large-textarea"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={`Describe the feature here...

Example:

Users can save their information and submit it for approval.

All mandatory fields must be completed before submission.

If a mandatory field is incomplete in another tab, the user
should be taken to that tab and the incomplete field should
be highlighted.`}
            />

            <div className="context-footer">
              <span>
                💡 The more context you provide, the better AI
                can identify hidden scenarios.
              </span>

              <button
                className="analyze-button"
                onClick={analyzeContext}
              >
                ✨ Analyze Context
              </button>
            </div>
          </div>
        </Section>

        {/* =====================================================
            REFERENCE MATERIAL
        ===================================================== */}

        <Section
          id="references"
          icon="🔗"
          title="Reference Material"
          description="Add any product evidence that can help AI understand the feature."
        >
          <div className="reference-grid">
            <ReferenceCard
              icon="🔗"
              title="Jira / PRD"
              description="Requirement, story, acceptance criteria or PRD"
              action="+ Add Jira / PRD"
            />

            <ReferenceCard
              icon="📘"
              title="Confluence Doc"
              description="Feature documentation or related product knowledge"
              action="+ Add Confluence"
            />

            <ReferenceCard
              icon="🖼️"
              title="UI Screenshots"
              description="Help AI understand the product visually"
              action="+ Add screenshots"
            />

            <ReferenceCard
              icon="📋"
              title="Existing Test Cases"
              description="Reuse approved QA coverage and patterns"
              action="+ Add test cases"
            />

            <ReferenceCard
              icon="📎"
              title="Others"
              description="Upload any other supporting document or file"
              action="+ Upload file"
            />

            <ReferenceCard
              icon="🎙️"
              title="Transcript"
              description="Paste meeting, discussion or requirement transcript"
              action="+ Paste transcript"
              onClick={() =>
                document
                  .getElementById("transcript")
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
              }
            />
          </div>

          {/* TRANSCRIPT */}

          <div
            className="transcript-panel"
            id="transcript"
          >
            <div className="transcript-header">
              <div className="transcript-heading">
                <div className="transcript-icon">
                  🎙️
                </div>

                <div>
                  <h3>Paste Transcript</h3>

                  <p>
                    Add conversations, grooming discussions, demos,
                    requirement walkthroughs or meeting notes.
                  </p>
                </div>
              </div>

              <span className="optional-tag">
                Optional
              </span>
            </div>

            <div className="transcript-content">
              <textarea
                className="transcript-textarea"
                value={transcript}
                onChange={(e) =>
                  setTranscript(e.target.value)
                }
                placeholder={`Paste your transcript here...

Example:

"During the discussion we decided that users should only be
able to submit the form when all mandatory fields are completed.

If the user has an error in another tab, the application
should take them to that tab and highlight the incomplete
fields..."`}
              />

              <div className="ai-extract-card">
                <div className="extract-title">
                  AI will extract
                </div>

                <ExtractItem text="Requirements & decisions" />
                <ExtractItem text="Assumptions & dependencies" />
                <ExtractItem text="Edge cases & hidden scenarios" />
                <ExtractItem text="Risks & failure conditions" />
              </div>
            </div>

            <div className="transcript-footer">
              <span>
                🔒 AI will distinguish confirmed requirements
                from assumptions.
              </span>

              <span>
                {transcript.length} characters
              </span>
            </div>
          </div>
        </Section>

        {/* =====================================================
            PRODUCT KNOWLEDGE
        ===================================================== */}

        <Section
          id="knowledge"
          icon="🧠"
          title="Product Knowledge"
          description="Existing product intelligence AI can reuse while generating tests."
        >
          <div className="knowledge-grid">
            {knowledgeItems.map((item) => (
              <KnowledgeCard
                key={item.title}
                icon={item.emoji}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>

          <div className="knowledge-summary">
            <div className="knowledge-summary-left">
              <span className="green-dot" />

              <strong>
                615 knowledge items available
              </strong>

              <span>
                • 18 relevant to this feature
              </span>
            </div>

            <button className="link-button">
              View relevant knowledge →
            </button>
          </div>
        </Section>

        {/* =====================================================
            AI UNDERSTANDING
        ===================================================== */}

        {analyzed && (
          <Section
            id="ai-understanding"
            icon="🔎"
            title="AI Understanding"
            description="AI has analyzed the information provided so far."
          >
            <div className="metrics">
              <Metric
                icon="🔀"
                value="4"
                label="Workflow Paths"
              />

              <Metric
                icon="📐"
                value="7"
                label="Business Rules"
              />

              <Metric
                icon="⚠️"
                value="6"
                label="Risk Areas"
              />

              <Metric
                icon="🔗"
                value="3"
                label="Dependencies"
              />
            </div>

            <div className="understanding-grid">
              <div className="understanding-panel">
                <div className="panel-title">
                  ⚠️ Potential Risk Areas
                </div>

                <Risk text="Mandatory field validation" />
                <Risk text="Cross-screen navigation" />
                <Risk text="Unsaved data handling" />
                <Risk text="Permission-based behaviour" />
                <Risk text="API validation and errors" />
                <Risk text="Regression impact" />
              </div>

              <div className="understanding-panel">
                <div className="panel-title">
                  🎯 Expected Coverage
                </div>

                <Coverage
                  label="Positive"
                  value="100%"
                  width="100%"
                />

                <Coverage
                  label="Negative"
                  value="92%"
                  width="92%"
                />

                <Coverage
                  label="Edge Cases"
                  value="88%"
                  width="88%"
                />

                <Coverage
                  label="Regression"
                  value="91%"
                  width="91%"
                />
              </div>
            </div>
          </Section>
        )}

        {/* =====================================================
            AI TEAM
        ===================================================== */}

        <Section
          id="ai-team"
          icon="🤖"
          title="Choose Your AI Team"
          description="Select the perspectives you want involved in generating and reviewing the suite."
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
                  <div className="agent-header">
                    <div className="agent-icon">
                      {agent.emoji}
                    </div>

                    <div
                      className={`checkbox ${
                        selected ? "checked" : ""
                      }`}
                    >
                      {selected && "✓"}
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

          {/* STRATEGY */}

          <div className="strategy-wrapper">
            <div className="strategy-heading">
              <h3>Generation Strategy</h3>

              <p>
                Decide how the selected agents should work.
              </p>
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
                  <h4>Single Agent</h4>

                  <p>
                    One selected agent generates the initial
                    test suite.
                  </p>
                </div>

                <div className="radio">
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
                  <h4>Multi-Agent Review</h4>

                  <p>
                    Agents collaborate, challenge coverage
                    and identify gaps.
                  </p>
                </div>

                <div className="radio">
                  {strategy === "multi" ? "●" : "○"}
                </div>
              </button>
            </div>
          </div>
        </Section>

        {/* =====================================================
            GENERATE
        ===================================================== */}

        <div className="generate-panel">
          <div className="generate-left">
            <div className="generate-icon">
              ✨
            </div>

            <div>
              <h2>
                Ready to build your test suite?
              </h2>

              <p>
                AI will analyze your context, product knowledge
                and selected perspectives before creating the
                initial test suite.
              </p>

              <div className="generate-stats">
                <span>
                  🤖 {selectedAgents.length} AI agents
                </span>

                <span>•</span>

                <span>
                  🧠 Product knowledge
                </span>

                <span>•</span>

                <span>
                  📎 References enabled
                </span>
              </div>
            </div>
          </div>

          <button
            className="generate-button"
            onClick={generateTestSuite}
          >
            Generate Test Suite
            <span>→</span>
          </button>
        </div>

        <div className="bottom-note">
          🔍 After generation, AI reviewers will challenge the
          suite before the Final Reviewer produces the final
          QA-ready test cases.
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   SIDEBAR
============================================================ */

function SidebarGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="sidebar-group">
      <div className="sidebar-group-title">
        {title}
      </div>

      {children}
    </div>
  );
}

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
      <span className="sidebar-emoji">
        {emoji}
      </span>

      <span>{label}</span>

      {active && (
        <span className="active-indicator" />
      )}
    </button>
  );
}

/* ============================================================
   SECTION
============================================================ */

function Section({
  id,
  icon,
  title,
  description,
  children,
}: {
  id?: string;
  icon: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      className="content-section"
      id={id}
    >
      <div className="section-top">
        <div className="section-icon">
          {icon}
        </div>

        <div>
          <h2>{title}</h2>

          <p>{description}</p>
        </div>
      </div>

      <div className="section-content">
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
  required,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="field">
      <label>
        {label}

        {required && (
          <span className="required">*</span>
        )}
      </label>

      <input
        className="text-input"
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        placeholder={placeholder}
      />
    </div>
  );
}

/* ============================================================
   REFERENCE CARD
============================================================ */

function ReferenceCard({
  icon,
  title,
  description,
  action,
  onClick,
}: {
  icon: string;
  title: string;
  description: string;
  action: string;
  onClick?: () => void;
}) {
  return (
    <button
      className="reference-card"
      onClick={onClick}
    >
      <div className="reference-icon">
        {icon}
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
   KNOWLEDGE
============================================================ */

function KnowledgeCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="knowledge-card">
      <div className="knowledge-icon">
        {icon}
      </div>

      <div className="knowledge-content">
        <div className="knowledge-title">
          {title}
        </div>

        <div className="knowledge-description">
          {description}
        </div>
      </div>

      <span className="knowledge-arrow">
        →
      </span>
    </div>
  );
}

/* ============================================================
   PROGRESS
============================================================ */

function ProgressStep({
  number,
  title,
  description,
  active = false,
}: {
  number: string;
  title: string;
  description: string;
  active?: boolean;
}) {
  return (
    <div
      className={`progress-step ${
        active ? "progress-active" : ""
      }`}
    >
      <div className="progress-number">
        {number}
      </div>

      <div>
        <div className="progress-title">
          {title}
        </div>

        <div className="progress-description">
          {description}
        </div>
      </div>
    </div>
  );
}

function ProgressLine() {
  return <div className="progress-line" />;
}

/* ============================================================
   AI EXTRACTION
============================================================ */

function ExtractItem({
  text,
}: {
  text: string;
}) {
  return (
    <div className="extract-item">
      <span>✓</span>
      {text}
    </div>
  );
}

/* ============================================================
   METRIC
============================================================ */

function Metric({
  icon,
  value,
  label,
}: {
  icon: string;
  value: string;
  label: string;
}) {
  return (
    <div className="metric">
      <div className="metric-icon">
        {icon}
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
   RISK
============================================================ */

function Risk({
  text,
}: {
  text: string;
}) {
  return (
    <div className="risk">
      <span />
      {text}
    </div>
  );
}

/* ============================================================
   COVERAGE
============================================================ */

function Coverage({
  label,
  value,
  width,
}: {
  label: string;
  value: string;
  width: string;
}) {
  return (
    <div className="coverage">
      <div className="coverage-header">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>

      <div className="coverage-track">
        <div
          className="coverage-fill"
          style={{ width }}
        />
      </div>
    </div>
  );
}