import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Application from "../src/models/Application.js";
import Job from "../src/models/Job.js";
import { getCompanyDashboardStats } from "../src/controllers/jobController.js";

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe("company dashboard statistics", () => {
  it("counts only each company's jobs and applications, with distinct applicants and workflow statuses", async (context) => {
    const jobs = [
      { _id: "job-a1", company: "company-a" },
      { _id: "job-a2", company: "company-a" },
      { _id: "job-b1", company: "company-b" },
    ];
    const applications = [
      { job: "job-a1", student: "student-a", status: "applied" },
      { job: "job-a2", student: "student-a", status: "shortlisted" },
      { job: "job-a2", student: "student-b", status: "applied" },
      { job: "job-a1", student: "student-c", status: "reviewing" },
      { job: "job-b1", student: "student-d", status: "applied" },
      { job: "job-b1", student: "student-e", status: "shortlisted" },
    ];
    const queriedCompanyIds = [];

    context.mock.method(Job, "find", (filter) => {
      queriedCompanyIds.push(filter.company);
      return {
        select(fields) {
          assert.equal(fields, "_id");
          return this;
        },
        async lean() {
          return jobs
            .filter((job) => job.company === filter.company)
            .map(({ _id }) => ({ _id }));
        },
      };
    });
    context.mock.method(Application, "distinct", async (field, filter) => {
      assert.equal(field, "student");
      const companyJobIds = new Set(filter.job.$in);
      return [
        ...new Set(
          applications
            .filter((application) => companyJobIds.has(application.job))
            .map((application) => application.student),
        ),
      ];
    });
    context.mock.method(Application, "countDocuments", async (filter) => {
      const companyJobIds = new Set(filter.job.$in);
      return applications.filter(
        (application) =>
          companyJobIds.has(application.job) &&
          application.status === filter.status,
      ).length;
    });

    async function loadStats(companyId) {
      const response = createResponse();
      await getCompanyDashboardStats({ user: { id: companyId } }, response);
      assert.equal(response.statusCode, 200);
      assert.equal(response.body.success, true);
      return response.body.statistics;
    }

    assert.deepEqual(await loadStats("company-a"), {
      jobsPosted: 2,
      totalApplicants: 3,
      submittedApplications: 2,
      shortlistedApplications: 1,
    });
    assert.deepEqual(await loadStats("company-b"), {
      jobsPosted: 1,
      totalApplicants: 2,
      submittedApplications: 1,
      shortlistedApplications: 1,
    });
    assert.deepEqual(queriedCompanyIds, ["company-a", "company-b"]);
  });
});
