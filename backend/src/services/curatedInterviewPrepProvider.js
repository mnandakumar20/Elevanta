import { randomInt } from "node:crypto";
import {
  buildCodingQuestions,
  buildFrequentQuestions,
  buildScenarioQuestions,
} from "./interviewPrepQuestionBanks.js";

const COMMON_TECHNICAL_TOPICS = [
  {
    topic: "data structures and algorithmic complexity",
    answer: "Choose a data structure that matches the operations the feature needs. Arrays are simple for ordered iteration, maps support fast key lookup, and sets prevent duplicate values. Explain time and space complexity for the important operations.",
    explanation: "Interviewers are looking for a reasoned choice rather than a memorized complexity table.",
    example: "Use a map to index records by ID when repeated lookups are more important than preserving insertion order.",
  },
  {
    topic: "automated testing",
    answer: "Test behavior at more than one level: focused unit tests for logic, integration tests for boundaries, and a small number of end-to-end checks for critical user flows. Keep tests deterministic and assert observable behavior.",
    explanation: "A useful test strategy finds regressions while keeping failures understandable.",
    example: "Test validation rules independently, then verify that a valid form submission reaches the expected API.",
  },
  {
    topic: "debugging a production issue",
    answer: "Reproduce the issue, identify its scope, inspect relevant logs and metrics, and form a testable hypothesis. Make the smallest safe change, add a regression test, and verify the result before closing the incident.",
    explanation: "A structured process avoids speculative fixes and reduces the chance of causing a second issue.",
    example: "Compare a failing request with a successful one and check which input or dependency differs.",
  },
  {
    topic: "secure handling of user input",
    answer: "Validate input at the server boundary, constrain its type and size, and use context-appropriate escaping or parameterized operations. Treat client-side validation as a usability aid, not a security control.",
    explanation: "Requests can bypass the browser, so trusted validation belongs on the server.",
    example: "Validate an ID's format before querying a database and use the database driver's parameterized filters.",
  },
  {
    topic: "performance profiling",
    answer: "Measure first, identify the slow path, and optimize the dominant cost. Re-measure under representative conditions and check that the change preserves correctness.",
    explanation: "Profiling keeps optimization focused on evidence rather than assumptions.",
    example: "Use a profiler or query plan to distinguish an expensive database lookup from slow rendering.",
  },
];

const GENERIC_TECHNICAL_TOPICS = [
  {
    topic: "choosing a programming language for a requirement",
    answer: "Compare the language's ecosystem, team familiarity, runtime characteristics, maintainability, and compatibility with existing systems. Choose based on constraints rather than personal preference alone.",
    explanation: "Language choice affects delivery and operations as well as implementation.",
    example: "Use the language already supported by the service when it meets the feature's performance and maintenance needs.",
  },
  {
    topic: "API contracts and compatibility",
    answer: "Define request and response shapes, validation, errors, and compatibility expectations. Make changes additive when possible and coordinate breaking changes with consumers.",
    explanation: "Stable contracts let teams evolve services independently.",
    example: "Add an optional response field before requiring it from existing clients.",
  },
  {
    topic: "version control and small changes",
    answer: "Keep changes focused, describe their intent in commits, and use branches or pull requests to make review and rollback manageable.",
    explanation: "Small, understandable changes are easier to validate and recover.",
    example: "Separate a behavior fix from unrelated formatting so reviewers can assess its impact.",
  },
  {
    topic: "reliable software deployment",
    answer: "Validate a change before release, use a repeatable deployment process, monitor the result, and have a clear rollback or mitigation path.",
    explanation: "Operational readiness is part of delivering a feature safely.",
    example: "Deploy behind a feature flag when gradual rollout is appropriate and monitor error rates.",
  },
  {
    topic: "technical documentation",
    answer: "Document decisions, setup steps, and non-obvious operational behavior where future users will find them. Keep documentation aligned with the implementation.",
    explanation: "Useful documentation reduces repeated discovery and helps teammates operate the system.",
    example: "Record an endpoint's authentication and validation requirements alongside its usage guidance.",
  },
];

const ROLE_PROFILES = [
  {
    label: "JavaScript Developer",
    signals: ["javascript", "js developer", "ecmascript"],
    topics: [
      {
        topic: "JavaScript hoisting",
        question: "Explain hoisting. How does it behave differently with var, let, and const?",
        answer: "JavaScript creates bindings before executing a scope's statements. A var binding is initialized to undefined, so it can be read before its declaration line; let and const bindings exist but remain uninitialized in the temporal dead zone until the declaration is evaluated. Function declarations are also initialized during the relevant setup phase.",
        explanation: "Hoisting describes observable binding behavior; it does not mean source lines are physically moved.",
        example: "Reading a let variable before its declaration throws a ReferenceError, while reading a declared var before assignment yields undefined.",
      },
      {
        topic: "closures",
        question: "What is a closure, and what is a practical use case?",
        answer: "A closure is a function together with access to lexical bindings from the scope where it was created. Those bindings remain available after the outer function returns. Closures are useful for encapsulating state, callbacks, and configuring reusable functions.",
        explanation: "The function retains access to bindings, not a frozen copy of their values.",
        example: "A debounce wrapper closes over its timer identifier so each call can cancel the prior timer.",
      },
      {
        topic: "the JavaScript event loop",
        question: "Explain the JavaScript event loop and the order in which promise callbacks and timers run.",
        answer: "Synchronous JavaScript runs on the current call stack. After the stack clears, the event loop processes queued jobs; promise reactions run as microtasks and are generally drained before the next timer or other task is selected. Exact host scheduling also depends on the browser or Node.js runtime.",
        explanation: "Knowing the queues helps explain why asynchronous callbacks run after the current stack.",
        example: "A resolved promise callback normally runs before a zero-delay setTimeout callback scheduled in the same synchronous turn.",
      },
      {
        topic: "synchronous and asynchronous execution",
        question: "What is the difference between synchronous and asynchronous execution, and what problems does async solve?",
        answer: "Synchronous work completes before the next statement proceeds and can block the thread. Asynchronous APIs let a program continue while waiting for I/O, then deliver a result or error later. Async does not automatically make CPU-bound work parallel.",
        explanation: "Concurrency during I/O waits differs from parallel execution of CPU work.",
        example: "Awaiting a database request yields control while the database responds, but a long synchronous loop still blocks the event loop.",
      },
      {
        topic: "Promise.all and Promise.allSettled",
        question: "Compare Promise.all() and Promise.allSettled(). When would you choose each?",
        answer: "Promise.all fulfills when every input fulfills and rejects as soon as one rejects, which suits work where every result is required. Promise.allSettled waits for every input and reports each fulfillment or rejection, which suits independent operations where partial outcomes matter.",
        explanation: "Neither combinator cancels the other operations when a rejection occurs.",
        example: "Use Promise.all for required page data; use allSettled when loading optional independent widgets.",
      },
      {
        topic: "loose and strict equality",
        question: "How do == and === differ, and why is strict equality usually preferred?",
        answer: "The loose equality operator may coerce operands before comparison; strict equality compares without that coercion. Strict equality is usually easier to reason about, while deliberate coercion should be explicit and tested.",
        explanation: "Implicit conversion can produce surprising results across different types.",
        example: "The expression 0 == false is true, while 0 === false is false.",
      },
      {
        topic: "prototypal inheritance",
        question: "How does prototypal inheritance work in JavaScript, and how is it different from class-based lookup?",
        answer: "An object can delegate property lookup to another object in its prototype chain. JavaScript class syntax provides a familiar way to create that delegation relationship; it does not replace the underlying prototype mechanism.",
        explanation: "Understanding delegation helps debug inherited methods and shared behavior.",
        example: "A class method is typically placed on the constructor's prototype and can be found through an instance's prototype chain.",
      },
      {
        topic: "debouncing and throttling",
        question: "Compare debouncing and throttling. Which would you use for search input versus scroll handling?",
        answer: "Debouncing waits until calls stop for a chosen interval and is useful when only the final input matters. Throttling limits calls to at most a chosen rate and is useful when periodic updates should continue during sustained activity.",
        explanation: "The correct technique depends on whether the product needs a trailing final action or regular bounded updates.",
        example: "Debounce a remote search request; throttle a scroll-position calculation.",
      },
      {
        topic: "shallow and deep copying",
        question: "What is the difference between a shallow copy and a deep copy, and what bug can a shallow copy cause?",
        answer: "A shallow copy creates a new outer object but keeps references to nested objects. A deep copy recursively duplicates nested data according to a defined serialization or cloning policy. Deep cloning is not always safe for values such as functions, dates, maps, or cyclic graphs.",
        explanation: "Aliased nested references can cause one apparent copy to mutate another.",
        example: "Copying an array of objects with spread duplicates the array but not the objects inside it.",
      },
      {
        topic: "the temporal dead zone",
        question: "What is the temporal dead zone, and how can it appear in real code?",
        answer: "The temporal dead zone is the interval from entering a lexical scope until a let or const declaration is initialized. Accessing that binding during the interval throws a ReferenceError, including through some order-dependent or cyclic module interactions.",
        explanation: "The binding exists but cannot be read before initialization.",
        example: "Calling a function that reads a later-declared const during module initialization can fail before the declaration executes.",
      },
    ],
  },
  {
    label: "Frontend Developer",
    signals: ["frontend", "front-end", "web developer", "user interface", "ui developer"],
    topics: [
      {
        topic: "semantic HTML and accessibility",
        answer: "Use elements according to their meaning, maintain a logical heading structure, label controls, and ensure keyboard and assistive-technology access. Test with keyboard navigation and accessibility tools.",
        explanation: "Semantics communicate structure to browsers, assistive technology, and maintainers.",
        example: "Use a button for an action and a link for navigation instead of styling a generic div as either.",
      },
      {
        topic: "responsive CSS layout",
        answer: "Start with flexible layouts, content-driven breakpoints, and relative sizing. Test the actual content at narrow and wide viewport sizes rather than targeting a device model.",
        explanation: "Responsive layouts adapt to available space and remain usable as content changes.",
        example: "Use CSS grid with minmax columns and switch to one column when the content no longer fits.",
      },
      {
        topic: "client-side state management",
        answer: "Keep state as close as possible to the components that use it, derive values rather than duplicating them, and move shared state upward only when multiple parts need it.",
        explanation: "A clear state owner reduces synchronization bugs and unnecessary complexity.",
        example: "Keep a dialog's open state locally, but share authenticated user data through the app's established session mechanism.",
      },
      {
        topic: "browser rendering and performance",
        answer: "Measure the user-visible bottleneck, reduce unnecessary work, optimize large assets, and avoid blocking the main thread. Verify improvements with browser performance tools.",
        explanation: "Frontend performance includes network, scripting, rendering, and interaction latency.",
        example: "Lazy-load a large route and profile a slow interaction before adding memoization.",
      },
      {
        topic: "handling asynchronous UI requests",
        answer: "Represent loading, success, empty, and error states explicitly. Prevent stale responses from overwriting newer results and provide a clear retry path when appropriate.",
        explanation: "Network operations are uncertain and should not leave users with ambiguous UI.",
        example: "Use an abort signal or request identity when a search query changes before the previous request completes.",
      },
    ],
  },
  {
    label: "Backend Developer",
    signals: ["backend", "back-end", "server developer", "api developer"],
    topics: [
      {
        topic: "REST API resource design",
        answer: "Model endpoints around resources, use HTTP methods consistently, validate request data, and return predictable status codes and response shapes. Document pagination and error behavior.",
        explanation: "A consistent API is easier for clients to integrate and maintain.",
        example: "Use POST to create a resource and return its ID with a 201 response.",
      },
      {
        topic: "database transactions and consistency",
        answer: "Use a transaction when multiple database writes must succeed or fail together. Keep the transaction short and understand the database's isolation guarantees.",
        explanation: "Transactions protect invariants across related changes, but should not be used indiscriminately.",
        example: "Update an order and reserve its inventory atomically so one cannot succeed without the other.",
      },
      {
        topic: "authentication versus authorization",
        answer: "Authentication establishes who is making a request; authorization checks what that identity may do. Enforce both on the server for every protected operation.",
        explanation: "A valid token alone should not grant access to another user's records or role-specific actions.",
        example: "Verify a student's token, then query only applications associated with that student's database ID.",
      },
      {
        topic: "idempotent request handling",
        answer: "Design retryable operations so repeating a request does not create unintended duplicate effects. Use a unique business key or idempotency key and handle conflicts clearly.",
        explanation: "Clients and intermediaries may retry when a response is lost.",
        example: "Enforce one application per student and job with a unique database index.",
      },
      {
        topic: "caching backend data",
        answer: "Cache only data with a clear freshness policy, select keys that include the relevant identity and parameters, and define invalidation when source data changes.",
        explanation: "Poorly scoped or stale caches can leak data or return misleading results.",
        example: "Include the company ID in a private company-jobs cache key and invalidate it after a job is updated.",
      },
    ],
  },
  {
    label: "Full Stack Developer",
    signals: ["full stack", "full-stack", "fullstack", "mern"],
    topics: [
      {
        topic: "designing a feature across UI and API boundaries",
        answer: "Clarify the user flow and data contract first, implement validation at both the interface and server boundary, and keep the server authoritative. Test the complete flow as well as each boundary.",
        explanation: "End-to-end features fail when the client and server make different assumptions.",
        example: "Agree on status values and error responses before wiring a form to a protected endpoint.",
      },
      {
        topic: "choosing where business logic belongs",
        answer: "Keep presentation behavior in the UI and security-sensitive or authoritative rules on the server. Share pure validation only when it does not replace server-side enforcement.",
        explanation: "The browser is under user control; server rules protect data integrity.",
        example: "A form can warn about a missing field, while the API still rejects that field when omitted.",
      },
      {
        topic: "keeping client and server data consistent",
        answer: "Use a clear API response as the source of truth, update local state only after confirmed writes, and refetch when concurrent changes may have occurred.",
        explanation: "Optimistic UI can be useful but needs rollback or reconciliation.",
        example: "After an application update, use the returned record or refetch it instead of relying on a demo cache.",
      },
      {
        topic: "managing configuration across environments",
        answer: "Keep environment-specific values out of source, validate required configuration on the server, and expose only explicitly safe public settings to the frontend.",
        explanation: "Configuration boundaries prevent secrets from leaking into browser bundles.",
        example: "Read a database URI on the backend, while the frontend receives only its public API base URL.",
      },
      {
        topic: "testing an end-to-end workflow",
        answer: "Test the UI state transitions, API authorization and validation, and persisted relationship between records. Include failure and retry cases.",
        explanation: "A workflow is only reliable when the user-visible result matches durable server state.",
        example: "Verify that a created record remains available after reloading and signing in again.",
      },
    ],
  },
  {
    label: "Java Developer",
    signals: ["java developer", "java engineer", "java"],
    topics: [
      {
        topic: "Java collections",
        answer: "Choose a collection based on ordering, uniqueness, concurrency, and lookup needs. Consider the performance of the operations the application actually performs.",
        explanation: "The List, Set, and Map interfaces express different data requirements.",
        example: "Use a HashMap for key-based lookup when ordering is not required.",
      },
      {
        topic: "immutability in Java",
        answer: "Use immutable values when state should not change after construction. Make fields final, avoid exposing mutable internals, and copy mutable inputs when necessary.",
        explanation: "Immutability simplifies reasoning and can make concurrent code safer.",
        example: "A value object can expose an unmodifiable list rather than its internal mutable list.",
      },
      {
        topic: "exception handling",
        answer: "Handle an exception where recovery or meaningful translation is possible. Preserve useful context, avoid swallowing errors, and do not use exceptions for normal control flow.",
        explanation: "Thoughtful exception handling helps callers respond without hiding the original problem.",
        example: "Translate a low-level database exception into a safe service error while retaining its cause for internal diagnosis.",
      },
      {
        topic: "Java streams",
        answer: "Use streams for clear transformations over collections, keep operations side-effect-light, and choose a loop when it communicates complex control flow better.",
        explanation: "Readable code matters more than using a stream for every iteration.",
        example: "Filter and map a list of records into a simple response DTO.",
      },
      {
        topic: "thread safety and concurrency",
        answer: "Identify shared mutable state, prefer immutable data or established concurrency primitives, and test race-sensitive behavior. Avoid assuming that individual operations make a whole workflow atomic.",
        explanation: "Concurrency bugs often arise between otherwise safe steps.",
        example: "Use a concurrent collection for shared access, but still coordinate multi-step updates with an appropriate lock or transaction.",
      },
    ],
  },
  {
    label: "Python Developer",
    signals: ["python developer", "python engineer", "python"],
    topics: [
      {
        topic: "Python's built-in data structures",
        answer: "Choose lists, tuples, sets, or dictionaries according to ordering, mutability, uniqueness, and lookup requirements. Keep the choice clear to readers.",
        explanation: "Built-in collections provide expressive tools for common data problems.",
        example: "Use a set to test membership or remove duplicate identifiers.",
      },
      {
        topic: "Python generators and iteration",
        answer: "A generator yields values lazily, which can reduce memory use for large or streaming inputs. Use it when consumers can process values incrementally.",
        explanation: "Lazy iteration avoids constructing a full intermediate collection.",
        example: "Read a large file line by line and transform each record as it is consumed.",
      },
      {
        topic: "Python exceptions and context managers",
        answer: "Catch only errors you can handle, preserve useful exception context, and use context managers to guarantee cleanup of resources.",
        explanation: "This makes failure behavior explicit and resource handling reliable.",
        example: "Use a with block for a file so it closes even if parsing raises an error.",
      },
      {
        topic: "asynchronous Python",
        answer: "Use asyncio for workloads that spend time waiting on compatible I/O, and keep CPU-heavy work out of the event loop. Make cancellation and error handling explicit.",
        explanation: "Async improves concurrency for I/O waits but does not automatically speed up CPU-bound work.",
        example: "Await multiple independent HTTP requests rather than blocking on each one sequentially.",
      },
      {
        topic: "Python package and environment management",
        answer: "Use a reproducible environment, declare dependencies, and isolate project packages. Pin or constrain versions according to the project's release practice.",
        explanation: "Isolation reduces conflicts and makes setup consistent across machines.",
        example: "Create a virtual environment and install dependencies from the project's lock or requirements file.",
      },
    ],
  },
  {
    label: "React Developer",
    signals: ["react developer", "react engineer", "react"],
    topics: [
      {
        topic: "React component state and props",
        answer: "Props are inputs from a parent; state is data owned by a component that can change over time. Keep state minimal and derive values when possible.",
        explanation: "Clear ownership prevents duplicated state from drifting out of sync.",
        example: "Pass a selected record as a prop, and keep only the dialog's open state locally.",
      },
      {
        topic: "React effects and cleanup",
        answer: "Use an effect to synchronize with an external system, list all reactive dependencies, and clean up subscriptions or pending work when the component changes or unmounts.",
        explanation: "Effects are not a general-purpose place for derived rendering logic.",
        example: "Remove a window event listener in the cleanup function that installed it.",
      },
      {
        topic: "React list keys",
        answer: "Use a stable unique key tied to the record identity so React can preserve the correct component state when a list changes.",
        explanation: "Array indexes can associate state with the wrong item after insertion or reordering.",
        example: "Use a database record ID rather than the current position in an application list.",
      },
      {
        topic: "React rendering performance",
        answer: "Profile first, then reduce unnecessary expensive work. Keep state localized and use memoization only when it avoids a measured cost.",
        explanation: "Premature memoization adds complexity without guaranteeing faster rendering.",
        example: "Memoize a costly derived result only after profiling shows repeated calculation is significant.",
      },
      {
        topic: "controlled form inputs",
        question: "What is the difference between controlled and uncontrolled React components, and when would you use each?",
        answer: "Keep the input value and its update handler aligned, validate for usability, and repeat authoritative validation on the server.",
        explanation: "Controlled fields make form state explicit while server checks remain essential.",
        example: "Disable submission while a request is pending and show the API's error if it rejects the data.",
      },
      {
        topic: "React re-renders",
        question: "What causes a React component to re-render, and what work happens during that update?",
        answer: "A component may render when its state changes, its parent renders, or a consumed context value changes. React calls render logic to describe the next UI, reconciles that description with the previous one, and commits necessary DOM changes. A render does not necessarily mean every DOM node is replaced.",
        explanation: "Separating render calculation from the commit phase helps reason about performance and effects.",
        example: "Changing one form field can render its owner and descendants; the browser DOM changes only where the committed output differs.",
      },
      {
        topic: "useEffect and useMemo",
        question: "How do useEffect and useMemo differ, and what is a common misuse of each?",
        answer: "useEffect synchronizes a component with an external system after rendering; useMemo caches a calculated value between renders when dependencies are unchanged. Do not use an effect for a value that can be derived during render, and do not use memoization as a correctness guarantee.",
        explanation: "Effects are for synchronization; memoization is an optional performance optimization.",
        example: "Subscribe to a browser event in an effect with cleanup, but use a direct calculation for a cheap filtered list.",
      },
      {
        topic: "prop drilling",
        question: "What is prop drilling, and how would you decide whether Context or another state solution is appropriate?",
        answer: "Prop drilling passes data through components that do not use it so a deeper component can receive it. Context can help with stable cross-tree values; a state library may help when updates, derived state, or debugging needs are broader. Local props remain simplest for localized relationships.",
        explanation: "Choose based on ownership and update patterns rather than moving every value to global state.",
        example: "A theme or current user may be shared through context, while a dialog's open state can remain local.",
      },
      {
        topic: "React reconciliation",
        question: "How does React reconciliation use element types and keys when updating a list?",
        answer: "React compares the next element tree with the previous one and uses element types and keys to match children. Stable keys let it associate an item with its prior component state when items move or are inserted. Index keys can misassociate state when list order changes.",
        explanation: "Reconciliation updates the existing tree where possible; it is not a full DOM replacement on every render.",
        example: "Use an application's stable record ID as a key rather than the current array index.",
      },
      {
        topic: "global state in React",
        question: "How would you manage global state in a React application without making every state value global?",
        answer: "Keep state near its owner, lift it only to the lowest common component that needs it, and use context or a state library for genuinely cross-cutting state. Server data often benefits from a query/cache layer rather than being duplicated as ad hoc global state.",
        explanation: "Separating UI state from server state reduces unnecessary coupling and stale copies.",
        example: "Share authenticated session information centrally while keeping a particular filter panel's expanded state local.",
      },
    ],
  },
  {
    label: "Node.js Developer",
    signals: ["node.js", "nodejs", "node developer", "node", "express"],
    topics: [
      {
        topic: "the Node.js event loop",
        answer: "The event loop coordinates JavaScript callbacks and asynchronous I/O. Avoid long synchronous work on the main thread because it delays unrelated requests.",
        explanation: "Non-blocking I/O supports concurrency, but CPU-heavy JavaScript can still block progress.",
        example: "Move a costly image transformation to a worker or suitable background process.",
      },
      {
        topic: "handling asynchronous errors",
        answer: "Await promises at clear boundaries, propagate failures to a central error handler, and return safe client messages without exposing internal details.",
        explanation: "Uncaught asynchronous errors can become unhandled rejections or failed requests.",
        example: "Wrap an awaited service call and translate known validation errors into 400 responses.",
      },
      {
        topic: "Node.js streams",
        answer: "Use streams to process large data incrementally and respect backpressure so a fast producer does not overwhelm a slower consumer.",
        explanation: "Streaming can lower memory use for large payloads.",
        example: "Pipe a large file through a transform instead of loading the entire file into memory.",
      },
      {
        topic: "Express middleware ordering",
        answer: "Place middleware in an order that reflects dependencies: parsing and request context, authentication and authorization, route logic, then error handling.",
        explanation: "A route should not act before its required parsing and security checks.",
        example: "Protect a company endpoint before its controller queries company-owned records.",
      },
      {
        topic: "modular Node.js services",
        answer: "Separate transport concerns from business logic and persistence. Define small interfaces so provider or storage implementations can change without rewriting routes.",
        explanation: "Clear module boundaries make services easier to test and replace.",
        example: "Keep an Express controller thin and delegate question selection to a provider service.",
      },
      {
        topic: "centralized Express error handling",
        question: "How would you implement centralized error handling in an Express application?",
        answer: "Pass errors to a final four-argument error middleware, map known validation and authorization errors to safe status codes, and return a consistent response shape. In Express 5, rejected route-handler promises are forwarded to error handling; still avoid swallowing errors and keep internal stack details out of production responses.",
        explanation: "A central boundary makes failures consistent while preserving useful server-side diagnostics.",
        example: "A controller can throw a typed not-found error and let the error middleware produce a 404 response.",
      },
      {
        topic: "simultaneous Node.js requests",
        question: "What happens when multiple requests arrive simultaneously in a Node.js server, and what can still block them?",
        answer: "The server can interleave progress while asynchronous I/O is pending, but JavaScript callbacks execute on the event loop thread. Long synchronous computation blocks that thread and delays unrelated requests. Use worker threads or a separate worker for CPU-heavy work when measurement justifies it.",
        explanation: "Asynchronous I/O concurrency is not the same as CPU parallelism.",
        example: "A synchronous loop over a million records can delay responses even for requests waiting on a database.",
      },
      {
        topic: "scalable Express application structure",
        question: "How would you structure an Express application as routes and business rules grow?",
        answer: "Separate route definitions, authentication and validation middleware, controllers, domain services, and persistence access. Keep controllers focused on HTTP translation and test domain logic independently. Share infrastructure through explicit dependencies rather than hidden global state.",
        explanation: "Clear boundaries make changes testable and prevent route files from becoming mixed-purpose modules.",
        example: "A route validates a request, a controller maps it to a service call, and a repository handles the database query.",
      },
      {
        topic: "authentication and authorization",
        question: "Explain the difference between authentication and authorization in a role-based API.",
        answer: "Authentication verifies the caller's identity; authorization decides whether that identity may perform the requested action on the requested resource. Enforce both on the server and include ownership checks where role membership alone is insufficient.",
        explanation: "A valid token must not grant access to another user's records or another role's operations.",
        example: "A company role may access company endpoints, but a company should still only edit jobs it owns.",
      },
      {
        topic: "Express middleware flow",
        question: "How does Express middleware pass control, and what mistakes around next() cause bugs?",
        answer: "Middleware receives request, response, and next; it can end the response, pass control with next(), or pass an error to error middleware. Calling next() after sending a response or calling it twice can create duplicate writes or headers-sent errors.",
        explanation: "Middleware order and exactly-once response control are important for reliable request handling.",
        example: "An authentication middleware should return immediately after a 401 instead of calling next afterward.",
      },
    ],
  },
  {
    label: "Software Developer",
    signals: ["software developer", "software engineer", "application developer"],
    topics: [
      {
        topic: "object-oriented design and composition",
        answer: "Encapsulate behavior with the data it governs, favor clear interfaces, and consider composition when inheritance would create tight coupling.",
        explanation: "The goal is code that is understandable and changeable, not a particular pattern.",
        example: "Compose a service from a repository and notifier rather than making it inherit unrelated behavior.",
      },
      {
        topic: "algorithmic complexity",
        answer: "Estimate time and space growth as input size increases, then choose a simpler approach unless the measured constraints require a more complex one.",
        explanation: "Complexity helps reason about scaling beyond a small sample.",
        example: "Replace a nested repeated search with a lookup map when large inputs make it costly.",
      },
      {
        topic: "maintainable code review",
        answer: "Review correctness, edge cases, security, and readability against the change's purpose. Give specific, respectful feedback and separate required fixes from preferences.",
        explanation: "Good reviews improve the code and help the team share understanding.",
        example: "Ask for a regression test around a failure case instead of making a vague request to 'improve quality'.",
      },
      {
        topic: "technical design trade-offs",
        answer: "Clarify constraints, compare the simplest viable options, and discuss their impact on reliability, complexity, cost, and future change.",
        explanation: "Strong design is context-dependent rather than one-size-fits-all.",
        example: "Choose a relational model when transactions and structured relationships are central requirements.",
      },
      {
        topic: "regression prevention",
        answer: "Reproduce the bug, add a focused test that fails before the fix, make a minimal correction, and run related tests.",
        explanation: "A regression test preserves the expected behavior for future changes.",
        example: "Add a test for an empty input before adjusting a parser's boundary handling.",
      },
    ],
  },
  {
    label: "MongoDB Developer",
    signals: ["mongodb", "mongo db", "mongo developer"],
    topics: [
      {
        topic: "embedding and referencing in MongoDB",
        question: "When would you embed related documents in MongoDB, and when would you reference them?",
        answer: "Embed data that is bounded, commonly read with its parent, and updated together. Reference independently changing or unbounded related records, or relationships that need separate queries. Choose from access patterns and consistency requirements rather than normalizing or embedding by habit.",
        explanation: "Embedding can reduce reads but duplicate or grow data; references support independent entities but may require additional queries.",
        example: "A small address snapshot can be embedded in an order, while a shared user account is usually referenced.",
      },
      {
        topic: "MongoDB indexes and compound index order",
        question: "How do MongoDB indexes improve query performance, and what trade-offs do they introduce?",
        answer: "An index lets MongoDB locate and order matching keys without scanning every document. Indexes consume storage and add write cost. For compound indexes, field order matters for supported prefixes, filters, and sorts, so validate the index against actual query shapes.",
        explanation: "An index should be justified by workload and confirmed with explain output.",
        example: "A compound index on companyId and createdAt can support company-scoped recent-job queries when it matches the filter and sort.",
      },
      {
        topic: "MongoDB aggregation pipelines",
        question: "What is an aggregation pipeline, and how would you use it without making a report query unexpectedly expensive?",
        answer: "An aggregation pipeline transforms documents through ordered stages such as match, project, group, lookup, and sort. Filter early when appropriate, limit fields, inspect explain output, and be cautious with stages that expand or join large collections.",
        explanation: "Stage order and input cardinality strongly affect work and memory.",
        example: "Match a company ID before grouping applications by status, then project only the fields needed for the dashboard.",
      },
      {
        topic: "preventing duplicate MongoDB records",
        question: "How would you prevent duplicate business records when requests arrive concurrently?",
        answer: "Define the business uniqueness rule and enforce it with a unique index or another atomic database constraint. Application-level check-then-insert logic alone has a race. Handle duplicate-key errors as a predictable conflict or idempotent result.",
        explanation: "The database constraint is the final authority when concurrent requests pass the same pre-check.",
        example: "A unique compound index on studentId and jobId can enforce one application per student and job.",
      },
      {
        topic: "MongoDB transactions",
        question: "When would you use a MongoDB transaction, and what would you avoid doing inside one?",
        answer: "Use a transaction when multiple document writes must commit or roll back together to preserve an invariant. Keep it short, avoid external network calls inside it, and understand deployment and retry requirements. A single-document atomic update may be simpler when it can represent the operation.",
        explanation: "Transactions provide multi-document atomicity but add operational and performance cost.",
        example: "Creating an interview and updating its application status may need atomic handling if the product requires both changes to succeed together.",
      },
      {
        topic: "diagnosing a slow MongoDB query",
        question: "How would you diagnose and optimize a slow MongoDB query?",
        answer: "Measure the query with representative data, inspect explain execution statistics, compare documents and keys examined with documents returned, and check filter/sort index use. Consider a suitable compound index, narrower projection, pagination, and query-shape changes; re-measure read and write impact.",
        explanation: "A query that returns few records but scans many is a useful optimization target.",
        example: "If filtering by status and sorting by createdAt, verify whether a compound index supports both operations.",
      },
      {
        topic: "single-document atomicity",
        question: "What atomicity guarantees does MongoDB provide for a single-document update, and when are they useful?",
        answer: "A single-document write is atomic: readers do not observe a partially applied document update. Model related fields together when their invariant can be maintained in one update, and use conditional filters to guard state transitions.",
        explanation: "Atomicity on one document can avoid a multi-document transaction for many workflows.",
        example: "Update an application status only when its current status is still submitted.",
      },
      {
        topic: "MongoDB pagination at scale",
        question: "How would you paginate a large MongoDB collection without relying on increasingly large skip values?",
        answer: "Use a stable indexed sort and a cursor containing the last sort key plus a unique tie-breaker. Validate the cursor, cap page size, and query with a range predicate. Offset pagination can remain reasonable for shallow pages when simplicity is more valuable.",
        explanation: "Cursor pagination limits the scan to records after the last seen position and handles concurrent inserts more predictably.",
        example: "Use createdAt and _id as a compound ordering and include both in the next-page cursor.",
      },
      {
        topic: "projection and covered queries",
        question: "Why should a MongoDB query project only needed fields, and what is a covered query?",
        answer: "Projection reduces data read and transferred to the application. A covered query can be answered entirely from an index when the filter and projected fields are present in that index, avoiding document fetches; extra index fields still have storage and write costs.",
        explanation: "Projection is a simple optimization, while a covered query requires matching the actual index and query shape.",
        example: "A dashboard count endpoint should return counts rather than every full application document.",
      },
      {
        topic: "Mongoose populate and aggregation lookup",
        question: "When would you use Mongoose populate versus an aggregation $lookup?",
        answer: "Use populate for straightforward reference hydration when its query behavior and result size are appropriate. Use aggregation lookup when a server-side pipeline needs joins, filtering, grouping, or projections across collections. Measure query count and payload size in either case.",
        explanation: "Convenience should not obscure the number or cost of database operations.",
        example: "A paginated list may use populate for a few display fields; a grouped report may be better expressed as an aggregation.",
      },
    ],
  },
  {
    label: "Database Developer",
    signals: ["database developer", "database engineer", "sql developer", "data platform"],
    topics: [
      {
        topic: "database normalization",
        answer: "Normalize related facts to reduce update anomalies, then use measured denormalization only when performance requirements justify the trade-off.",
        explanation: "Schema design balances consistency and query needs.",
        example: "Store a customer once and reference its ID from orders rather than repeating changing contact data.",
      },
      {
        topic: "index design",
        answer: "Index fields used by frequent filters, joins, and sorts, then validate the result with query plans and workload measurements. Remember that indexes cost storage and slow writes.",
        explanation: "Indexes are workload-specific and more indexes are not always better.",
        example: "A compound index may help a query filtering by tenant and sorting by creation time.",
      },
      {
        topic: "transaction isolation",
        answer: "Choose an isolation level that protects the operation's invariants while understanding its concurrency cost. Use transactions for related writes that must remain consistent.",
        explanation: "Isolation controls what concurrent transactions can observe.",
        example: "Use an atomic conditional update to prevent two requests from reserving the same last item.",
      },
      {
        topic: "reading query plans",
        answer: "Inspect whether the query scans or uses an appropriate index, estimate how many records it examines, and test with representative data.",
        explanation: "A query plan helps identify the actual cost rather than guessing from SQL appearance.",
        example: "Check whether a filter and sort use the expected compound index.",
      },
      {
        topic: "relational and document data modeling",
        answer: "Choose a model based on access patterns, consistency requirements, and relationship shape. Avoid duplicating mutable facts without a clear synchronization strategy.",
        explanation: "Both relational and document databases can be appropriate for different workloads.",
        example: "Reference independently updated users while embedding small, stable values that are always read together.",
      },
    ],
  },
];

const HR_QUESTIONS = [
  {
    questions: [
      "Tell me about yourself and your path to this role.",
      "Which parts of your background are most relevant to this position?",
      "How would you introduce yourself to a new project team?",
    ],
    focus: "Give a concise present-past-future summary and connect it to the role.",
  },
  {
    questions: [
      "Why are you interested in this role?",
      "What interests you about this kind of work?",
      "How does this role fit your current goals?",
    ],
    focus: "Connect a genuine interest, relevant skills, and what you hope to contribute or learn.",
  },
  {
    questions: [
      "What strength would help you succeed in this role?",
      "Which skill do teammates most value from you?",
      "What is one capability you would bring to this team?",
    ],
    focus: "Name one strength and support it with a real example or observable behavior.",
  },
  {
    questions: [
      "What is a skill you are currently working to improve?",
      "How do you respond when you find a gap in your knowledge?",
      "What have you been learning recently?",
    ],
    focus: "Choose a genuine development area and explain the practical steps you are taking.",
  },
  {
    questions: [
      "Tell me about a time you worked with someone who had a different perspective.",
      "How do you handle disagreement within a team?",
      "How would you make sure a team discussion stays constructive?",
    ],
    focus: "Use a real academic, project, volunteer, or work example; explain how you listened and reached a next step.",
  },
  {
    questions: [
      "How do you respond to constructive feedback?",
      "Tell me about feedback that changed how you approached a task.",
      "What would you do if you disagreed with feedback on your work?",
    ],
    focus: "Show that you seek to understand feedback, evaluate it, and follow up on the result.",
  },
  {
    questions: [
      "Describe a challenging problem you worked through.",
      "What do you do when a task feels unfamiliar?",
      "How do you stay effective when an approach does not work?",
    ],
    focus: "Use a genuine example; describe the challenge, your actions, and what you learned.",
  },
  {
    questions: [
      "How do you organize work when you have several deadlines?",
      "What do you do if you think a deadline may be missed?",
      "How do you decide what to work on first?",
    ],
    focus: "Explain how you clarify urgency, break work into steps, communicate risk early, and re-evaluate priorities.",
  },
  {
    questions: [
      "What accomplishment are you proud of?",
      "What project or learning milestone best represents your effort?",
      "What is something you completed that taught you a lot?",
    ],
    focus: "Choose an honest example and emphasize your contribution, outcome, and learning.",
  },
  {
    questions: [
      "What would you like to ask us about the role or team?",
      "What information would help you understand the team's work?",
      "Which questions would help you decide whether this role is a good fit?",
    ],
    focus: "Ask specific, respectful questions about success measures, collaboration, onboarding, or the work itself.",
  },
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(text, term) {
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}($|[^a-z0-9])`, "i").test(text);
}

function chooseRoleProfile(jobTitle, jobDescription) {
  const title = jobTitle.toLowerCase();
  const description = jobDescription.toLowerCase();
  let bestProfile = null;
  let bestScore = 0;

  for (const profile of ROLE_PROFILES) {
    const score = profile.signals.reduce(
      (total, signal) =>
        total + (containsTerm(title, signal) ? 4 : 0) +
        (containsTerm(description, signal) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestProfile = profile;
      bestScore = score;
    }
  }

  return bestProfile;
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = randomInt(index + 1);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function makeTechnicalQuestions(role, topics) {
  return topics.flatMap((item) => [
    {
      question:
        item.question ||
        `Explain ${item.topic} and how you would apply it in a ${role} role.`,
      answer: item.answer,
      explanation: item.explanation,
      example: item.example,
      conceptId: item.topic,
    },
    {
      question:
        item.followupQuestion ||
        `What trade-offs would you consider when applying ${item.topic} to a ${role} task?`,
      answer:
        item.followupAnswer ||
        `Start with the task's correctness and maintainability requirements, then compare the available approaches for performance, complexity, and operational cost. For ${item.topic}, explain why the selected approach fits the constraints and how you would verify that choice.`,
      explanation:
        item.followupExplanation ||
        "A strong answer states the constraints before defending a technical choice.",
      example: item.example,
      conceptId: item.topic,
    },
    {
      question:
        item.scenarioQuestion ||
        `How would you investigate a defect related to ${item.topic} in a ${role} task?`,
      answer:
        item.scenarioAnswer ||
        "Reproduce the behavior, narrow it to the smallest failing case, and inspect relevant inputs and system boundaries. Check the expected behavior against the implementation, make a focused fix, and add a regression test.",
      explanation:
        item.scenarioExplanation ||
        "A repeatable debugging process is more reliable than changing code based on a guess.",
      example:
        item.example ||
        `Use a focused test or diagnostic around ${item.topic}, then confirm the fix with the original failing case.`,
      conceptId: item.topic,
    },
  ]);
}

function makeHRQuestions(experienceLevel) {
  const fresher = experienceLevel === "fresher" || experienceLevel === "beginner";
  const answer = fresher
    ? "A truthful structure could be: I am developing my skills in [relevant area]. In a course, personal, or academic project, I [specific contribution]. That helped me learn [lesson], and I am interested in applying it while continuing to grow. Replace each bracket with your real experience; do not claim professional work you have not done."
    : "A truthful structure could be: In [relevant context], I was responsible for [specific contribution]. I approached it by [actions], which led to [verifiable outcome]. I learned [lesson] and would apply it here by [connection to role]. Use a real example and do not overstate your role.";

  return HR_QUESTIONS.flatMap((item, index) =>
    item.questions.map((question) => ({
      question,
      answer,
      tips: item.focus,
      conceptId: `hr-${index}`,
      universal: true,
    })),
  );
}

function distributeQuestions(count, categories) {
  const baseCount = Math.floor(count / categories.length);
  const remainder = count % categories.length;
  return categories.map((category, index) => ({
    category,
    count: baseCount + (index < remainder ? 1 : 0),
  }));
}

const CATEGORY_NAMES = {
  technical: "Technical Fundamentals",
  frequent: "Frequently Asked Technical Questions",
  coding: "Coding and Problem-Solving",
  scenario: "Scenario-Based",
  hr: "HR / Behavioral",
};

const SKILL_SIGNALS = [
  { id: "javascript", aliases: ["JavaScript", "ECMAScript", "JS"] },
  { id: "react", aliases: ["React.js", "ReactJS"] },
  { id: "node.js", aliases: ["Node.js", "NodeJS", "Node"] },
  { id: "express.js", aliases: ["Express.js", "Express"] },
  { id: "rest-apis", aliases: ["REST APIs", "REST API", "RESTful API"] },
  { id: "mongodb", aliases: ["MongoDB", "Mongo DB"] },
  { id: "databases", aliases: ["database", "databases", "PostgreSQL", "MySQL", "SQL"] },
  { id: "authentication", aliases: ["authentication", "authorization", "JWT", "auth"] },
  { id: "middleware", aliases: ["middleware"] },
  { id: "error-handling", aliases: ["error handling", "exception handling", "error middleware"] },
  { id: "api-security", aliases: ["API security", "secure API", "CORS", "XSS"] },
  { id: "html", aliases: ["HTML", "semantic HTML"] },
  { id: "css", aliases: ["CSS"] },
  { id: "responsive-design", aliases: ["responsive design", "responsive layout", "responsive CSS"] },
  { id: "accessibility", aliases: ["accessibility", "accessible", "assistive technology"] },
  { id: "state-management", aliases: ["state management", "global state", "React state"] },
  { id: "api-integration", aliases: ["API integration", "API request", "API endpoint", "API contract", "HTTP request", "API"] },
  { id: "frontend-backend-integration", aliases: ["frontend and backend", "front-end and back-end", "client and server", "end-to-end workflow"] },
  { id: "architecture", aliases: ["architecture", "application structure", "system design", "modular services"] },
  { id: "testing", aliases: ["testing", "unit test", "integration test", "automated test"] },
  { id: "performance", aliases: ["performance", "profiling", "optimization", "slow query"] },
  { id: "debugging", aliases: ["debugging", "investigate a defect", "troubleshoot"] },
  { id: "algorithms", aliases: ["algorithm", "data structure", "coding challenge", "time complexity"] },
  { id: "python", aliases: ["Python", "asyncio"] },
  { id: "java", aliases: ["Java", "Java collections"] },
  { id: "typescript", aliases: ["TypeScript"] },
  { id: "deployment", aliases: ["deployment", "deploy", "production environment", "CI/CD"] },
  { id: "version-control", aliases: ["version control", "Git", "code review"] },
  { id: "documentation", aliases: ["documentation", "technical docs"] },
  { id: "caching", aliases: ["caching", "cache invalidation"] },
  { id: "transactions", aliases: ["transaction", "atomicity", "consistency"] },
  { id: "pagination", aliases: ["pagination", "cursor pagination"] },
  { id: "idempotency", aliases: ["idempotency", "duplicate submission", "duplicate application"] },
  { id: "browser-storage", aliases: ["localStorage", "sessionStorage", "browser storage"] },
  { id: "frontend-development", aliases: ["frontend", "front-end", "user interface", "UI developer"] },
  { id: "backend-development", aliases: ["backend", "back-end", "server developer", "API developer"] },
  { id: "fullstack-development", aliases: ["full stack", "full-stack", "fullstack", "MERN"] },
];

const ROLE_BASELINE_SKILLS = {
  frontend: [
    "frontend-development", "html", "css", "javascript", "responsive-design",
    "accessibility", "state-management", "api-integration", "performance",
  ],
  backend: [
    "backend-development", "rest-apis", "databases", "authentication",
    "middleware", "error-handling", "api-security", "api-integration",
  ],
  fullstack: [
    "fullstack-development", "frontend-backend-integration", "architecture",
    "rest-apis", "api-integration", "testing", "authentication",
  ],
  software: [
    "algorithms", "testing", "api-security", "performance", "debugging",
    "api-integration", "architecture", "deployment", "version-control",
  ],
};
const CONCRETE_STACK_SKILLS = new Set([
  "react",
  "node.js",
  "express.js",
  "mongodb",
  "python",
  "java",
  "typescript",
  "html",
  "css",
]);

function extractSkills(text) {
  const normalized = text.toLowerCase();
  const skills = new Set();
  for (const signal of SKILL_SIGNALS) {
    if (signal.aliases.some((alias) => containsTerm(normalized, alias.toLowerCase()))) {
      skills.add(signal.id);
    }
  }
  if (
    /\bReact\b/.test(text) ||
    (/\breact\b/i.test(text) &&
      /\b(frontend|front-end|javascript|jsx|hooks|components?)\b/i.test(text))
  ) {
    skills.add("react");
  }
  if (skills.has("react") || skills.has("node.js") || skills.has("express.js")) {
    skills.add("javascript");
  }
  if (skills.has("express.js")) skills.add("node.js");
  if (containsTerm(normalized, "mern")) {
    skills.add("react");
    skills.add("node.js");
    skills.add("mongodb");
    skills.add("javascript");
  }
  return skills;
}

export function extractInterviewPrepSkills(jobTitle = "", jobDescription = "") {
  return [...extractSkills(`${jobTitle}\n${jobDescription}`)];
}

function getRoleSkills(profile, input, explicitSkills) {
  const skills = new Set(explicitSkills);
  const label = profile?.label.toLowerCase() || "";

  if (label.includes("frontend") || label.includes("react")) {
    ROLE_BASELINE_SKILLS.frontend.forEach((skill) => skills.add(skill));
  }
  if (label.includes("backend") || label.includes("node.js")) {
    ROLE_BASELINE_SKILLS.backend.forEach((skill) => skills.add(skill));
  }
  if (label.includes("full stack")) {
    ROLE_BASELINE_SKILLS.fullstack.forEach((skill) => skills.add(skill));
  }
  if (label.includes("software developer")) {
    ROLE_BASELINE_SKILLS.software.forEach((skill) => skills.add(skill));
  }
  if (
    !profile &&
    /\b(developer|engineer|programmer|software|web application)\b/i.test(
      `${input.jobTitle} ${input.jobDescription}`,
    )
  ) {
    ROLE_BASELINE_SKILLS.software.forEach((skill) => skills.add(skill));
  }
  if (skills.has("react") || skills.has("node.js") || skills.has("express.js")) {
    skills.add("javascript");
  }
  return skills;
}

function hasMatchingSkill(candidateSkills, roleSkills) {
  return candidateSkills.some((skill) => roleSkills.has(skill));
}

function hasCompatibleTechnologies(candidateSkills, roleSkills) {
  return [...candidateSkills].every(
    (skill) => !CONCRETE_STACK_SKILLS.has(skill) || roleSkills.has(skill),
  );
}

function experienceFit(question, experienceLevel) {
  const text = question.toLowerCase();
  const foundational = /\b(what is|what are|what happens|what causes|how does|how do|explain|difference between|implement the coding challenge)\b/.test(text);
  const applied = /\b(how would|compare|when would|investigate|design|trade-offs?)\b/.test(text);
  const advanced = /\b(concurrent|at scale|architecture|transaction|atomic|optimize|production|invariants|performance)\b/.test(text);

  if (experienceLevel === "fresher" || experienceLevel === "beginner") {
    return (foundational ? 3 : 0) + (applied ? 1 : 0) - (advanced ? 2 : 0);
  }
  if (experienceLevel === "intermediate") {
    return (applied ? 2 : 0) + (advanced ? 1 : 0);
  }
  return (advanced ? 3 : 0) + (applied ? 2 : 0) - (foundational ? 1 : 0);
}

function rankQuestions(questions, roleSkills, explicitSkills, experienceLevel) {
  const uniqueByConcept = new Map();
  for (const question of shuffle(questions)) {
    const skillTags = question.skillTags || extractSkills(
      `${question.topic || ""} ${question.scenario || ""} ${question.question}`,
    );
    if (!hasCompatibleTechnologies(skillTags, roleSkills)) continue;
    if (!question.universal && !hasMatchingSkill([...skillTags], roleSkills)) continue;

    const explicitMatches = [...skillTags].filter((skill) => explicitSkills.has(skill)).length;
    const roleMatches = [...skillTags].filter((skill) => roleSkills.has(skill)).length;
    const experienceScore = experienceFit(question.question, experienceLevel);
    const score = explicitMatches * 5 + roleMatches;
    const candidate = {
      ...question,
      skillTags,
      relevanceScore: score,
      experienceScore,
    };
    const conceptId = question.conceptId || question.codingProblemId || question.question;
    const current = uniqueByConcept.get(conceptId);
    if (
      !current ||
      candidate.experienceScore > current.experienceScore ||
      (candidate.experienceScore === current.experienceScore &&
        candidate.relevanceScore > current.relevanceScore)
    ) {
      uniqueByConcept.set(conceptId, candidate);
    }
  }

  const remaining = [...uniqueByConcept.values()];
  const ordered = [];
  const coveredExplicitSkills = new Set();
  while (remaining.length) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let index = 0; index < remaining.length; index += 1) {
      const question = remaining[index];
      const matchedExplicitSkills = [...question.skillTags].filter((skill) =>
        explicitSkills.has(skill),
      );
      const newSkills = matchedExplicitSkills.filter(
        (skill) => !coveredExplicitSkills.has(skill),
      ).length;
      const repeatedSkills = matchedExplicitSkills.length - newSkills;
      const score =
        question.relevanceScore +
        question.experienceScore +
        newSkills * 100 -
        repeatedSkills * 25;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }

    const [question] = remaining.splice(bestIndex, 1);
    ordered.push(question);
    for (const skill of question.skillTags) {
      if (explicitSkills.has(skill)) coveredExplicitSkills.add(skill);
    }
  }
  return ordered;
}

function isSoftwareRole(profile, input, roleSkills) {
  return Boolean(
    profile ||
    [...roleSkills].some((skill) => SKILL_SIGNALS.some(
      (signal) => signal.id === skill && !signal.id.endsWith("-development"),
    )) ||
    /\b(developer|engineer|programmer|software|web application)\b/i.test(
      `${input.jobTitle} ${input.jobDescription}`,
    ),
  );
}

function buildTechnicalQuestionPool(role, profile, roleSkills, isSoftware) {
  const topics = [];
  for (const roleProfile of ROLE_PROFILES) {
    const isSelectedProfile = roleProfile === profile;
    for (const item of roleProfile.topics) {
      const tags = extractSkills(`${item.topic} ${item.question || ""}`);
      if (isSelectedProfile || hasMatchingSkill([...tags], roleSkills)) {
        topics.push({ ...item, sourceProfile: roleProfile.label });
      }
    }
  }

  if (isSoftware && !profile) {
    topics.push(...GENERIC_TECHNICAL_TOPICS);
  }
  if (isSoftware) topics.push(...COMMON_TECHNICAL_TOPICS);

  const questions = makeTechnicalQuestions(role, topics);
  return questions.map((question) => ({
    ...question,
    skillTags: extractSkills(
      `${question.conceptId || ""} ${question.question} ${question.example || ""}`,
    ),
    universal: isSoftware,
  }));
}

function redistributeQuestions(distribution, rankedPools, requestedCount) {
  const selected = new Map(distribution.map(({ category }) => [category, []]));
  const seenQuestions = new Set();

  for (const { category, count } of distribution) {
    for (const question of rankedPools[category].slice(0, count)) {
      const normalizedQuestion = question.question.trim().toLowerCase();
      if (seenQuestions.has(normalizedQuestion)) continue;
      selected.get(category).push(question);
      seenQuestions.add(normalizedQuestion);
    }
  }

  let total = [...selected.values()].reduce((sum, questions) => sum + questions.length, 0);
  while (total < requestedCount) {
    let added = false;
    for (const { category } of distribution) {
      const next = rankedPools[category].find(
        (question) => !seenQuestions.has(question.question.trim().toLowerCase()),
      );
      if (!next) continue;
      selected.get(category).push(next);
      seenQuestions.add(next.question.trim().toLowerCase());
      total += 1;
      added = true;
      if (total === requestedCount) break;
    }
    if (!added) break;
  }
  return selected;
}

export async function generateCuratedInterviewPrep(input) {
  const profile = chooseRoleProfile(input.jobTitle, input.jobDescription);
  const role = input.jobTitle || profile?.label || "software developer";
  const explicitSkills = extractSkills(`${input.jobTitle} ${input.jobDescription}`);
  const roleSkills = getRoleSkills(profile, input, explicitSkills);
  const softwareRole = isSoftwareRole(profile, input, roleSkills);
  const frequentQuestions = buildFrequentQuestions(role).map((question) => ({
    ...question,
    skillTags: extractSkills(`${question.scenario || ""} ${question.question}`),
    universal: question.universal || /walk me through a project/i.test(question.question),
  }));
  const scenarioQuestions = buildScenarioQuestions().map((question) => ({
    ...question,
    conceptId: question.conceptId || question.scenario,
    skillTags: extractSkills(`${question.scenario || ""} ${question.question}`),
  }));
  const codingQuestions = buildCodingQuestions().map((question) => ({
    ...question,
    skillTags: new Set(["javascript", "algorithms"]),
  }));
  const questionPools = {
    technical: buildTechnicalQuestionPool(role, profile, roleSkills, softwareRole),
    frequent: frequentQuestions,
    coding: roleSkills.has("javascript") ? codingQuestions : [],
    scenario: scenarioQuestions,
    hr: makeHRQuestions(input.experienceLevel),
  };
  const rankedPools = Object.fromEntries(
    input.categories.map((category) => [
      category,
      rankQuestions(questionPools[category], roleSkills, explicitSkills, input.experienceLevel),
    ]),
  );
  const distribution = distributeQuestions(input.questionCount, input.categories);
  const selectedQuestions = redistributeQuestions(
    distribution,
    rankedPools,
    input.questionCount,
  );
  let questionNumber = 1;
  const categories = distribution
    .map(({ category }) => ({
      name: CATEGORY_NAMES[category],
      questions: selectedQuestions.get(category).map((question) => {
        const {
          conceptId,
          skillTags,
          universal,
          relevanceScore,
          experienceScore,
          ...publicQuestion
        } = question;
        return {
          number: questionNumber++,
          ...publicQuestion,
        };
      }),
    }))
    .filter((category) => category.questions.length > 0);
  const actualCount = questionNumber - 1;
  const categoryShortfalls = distribution
    .filter(({ category, count }) => selectedQuestions.get(category).length < count)
    .map(({ category }) => CATEGORY_NAMES[category]);
  const noticeParts = [];

  if (actualCount < input.questionCount) {
    noticeParts.push(
      `The curated bank has ${actualCount} distinct relevant question${actualCount === 1 ? "" : "s"} for these role details and categories, fewer than the ${input.questionCount} requested. Try adding role-specific skills or selecting more categories.`,
    );
  } else {
    noticeParts.push(
      "Questions are selected from Elevanta's curated bank based on your role details.",
    );
  }
  if (categoryShortfalls.length) {
    noticeParts.push(
      `There were not enough distinct matches for ${categoryShortfalls.join(", ")}; available questions from the other selected categories were used to fill the set where possible.`,
    );
  }

  return {
    provider: "curated",
    providerLabel: "Curated Practice Questions",
    jobTitle: role,
    experienceLevel: input.experienceLevel,
    requestedQuestionCount: input.questionCount,
    notice: noticeParts.join(" "),
    categories,
  };
}
