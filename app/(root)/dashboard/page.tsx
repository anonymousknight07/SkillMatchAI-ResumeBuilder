import React from "react";
import PageWrapper from "@/components/common/PageWrapper";
import DashboardCards from "@/components/layout/DashboardCards";
import Header from "@/components/layout/Header";

export const metadata = { title: "My resumes — SkillMatch" };

const Dashboard = () => (
  <PageWrapper>
    <Header />
    <DashboardCards />
  </PageWrapper>
);

export default Dashboard;
