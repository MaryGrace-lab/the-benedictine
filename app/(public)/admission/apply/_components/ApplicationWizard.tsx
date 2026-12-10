"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApplicationForm } from "../_hooks/useApplicationForm";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  User,
  Users,
  GraduationCap,
  Heart,
  Upload,
  ClipboardCheck,
  Loader2,
  CheckCircle2,
  Mail,
  Search,
} from "lucide-react";
import StepPersonalInfo from "./StepPersonalInfo";
import StepParentInfo from "./StepParentInfo";
import StepAcademicInfo from "./StepAcademicInfo";
import StepMedicalInfo from "./StepMedicalInfo";
import StepDocuments from "./StepDocuments";
import StepReview from "./StepReview";
import Link from "next/link";
import {
  personalInfoSchema,
  parentInfoSchema,
  academicInfoSchema,
  medicalInfoSchema,
} from "../_schema/applicationSchema";

const steps = [
  { number: 1, title: "Personal Info", icon: User, schema: personalInfoSchema },
  { number: 2, title: "Parent Info", icon: Users, schema: parentInfoSchema },
  { number: 3, title: "Academic", icon: GraduationCap, schema: academicInfoSchema },
  { number: 4, title: "Medical", icon: Heart, schema: medicalInfoSchema },
  { number: 5, title: "Documents", icon: Upload },
  { number: 6, title: "Review", icon: ClipboardCheck },
];

export default function ApplicationWizard() {
  const formData = useApplicationForm();
  const { currentStep, nextStep, prevStep } = formData;
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const progress = (currentStep / 6) * 100;

  // Build validation data for a specific step
  const buildStepData = (step: number, data: any) => {
    switch (step) {
      case 1:
        return {
          surname: data.surname,
          firstName: data.firstName,
          middleName: data.middleName || undefined,
          gender: data.gender,
          dateOfBirth: data.dateOfBirth,
          placeOfBirth: data.placeOfBirth,
          nationality: data.nationality,
          stateOfOrigin: data.stateOfOrigin,
          lga: data.lga,
          religion: data.religion,
          bloodGroup: data.bloodGroup || undefined,
          genotype: data.genotype || undefined,
        };
      case 2:
        return {
          fatherName: data.fatherName,
          motherName: data.motherName,
          guardianName: data.guardianName || undefined,
          occupation: data.occupation,
          email: data.email,
          phoneNumber: data.phoneNumber,
          alternatePhone: data.alternatePhone || undefined,
          residentialAddress: data.residentialAddress,
          emergencyContact: data.emergencyContact,
          emergencyPhone: data.emergencyPhone,
        };
      case 3:
        return {
          previousSchool: data.previousSchool || undefined,
          previousClass: data.previousClass || undefined,
          applyingClass: data.applyingClass,
          session: data.session,
        };
      case 4:
        return {
          allergies: data.allergies || undefined,
          medicalConditions: data.medicalConditions || undefined,
          specialNeeds: data.specialNeeds || undefined,
          emergencyMedicalInfo: data.emergencyMedicalInfo || undefined,
        };
      default:
        return {};
    }
  };

  const handleNext = () => {
    setError("");
    if (currentStep === 5) {
      if (!formData.documents.birthCertificate || !formData.documents.passportPhoto) {
        setError(
          "Please upload both the Birth Certificate and Passport Photograph before proceeding to review."
        );
        return;
      }
      nextStep();
      return;
    }

    const stepSchema = steps.find((s) => s.number === currentStep)?.schema;
    if (!stepSchema) {
      nextStep();
      return;
    }

    const data = buildStepData(currentStep, formData);
    const result = stepSchema.safeParse(data);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path.join(".");
        errors[field] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    nextStep();
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/admission/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surname: formData.surname,
          firstName: formData.firstName,
          middleName: formData.middleName,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          placeOfBirth: formData.placeOfBirth,
          nationality: formData.nationality,
          stateOfOrigin: formData.stateOfOrigin,
          lga: formData.lga,
          religion: formData.religion,
          bloodGroup: formData.bloodGroup,
          genotype: formData.genotype,
          fatherName: formData.fatherName,
          motherName: formData.motherName,
          guardianName: formData.guardianName,
          occupation: formData.occupation,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
          alternatePhone: formData.alternatePhone,
          residentialAddress: formData.residentialAddress,
          emergencyContact: formData.emergencyContact,
          emergencyPhone: formData.emergencyPhone,
          previousSchool: formData.previousSchool,
          previousClass: formData.previousClass,
          applyingClass: formData.applyingClass,
          session: formData.session,
          allergies: formData.allergies,
          medicalConditions: formData.medicalConditions,
          specialNeeds: formData.specialNeeds,
          emergencyMedicalInfo: formData.emergencyMedicalInfo,
          documents: formData.documents,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setRegistrationNumber(data.registrationNumber);
        setSubmitted(true);
        formData.resetForm();
      } else {
        setError(data.error || "Submission failed. Please try again.");
      }
    } catch (err) {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    const props = { errors: fieldErrors };
    switch (currentStep) {
      case 1:
        return <StepPersonalInfo {...props} />;
      case 2:
        return <StepParentInfo {...props} />;
      case 3:
        return <StepAcademicInfo {...props} />;
      case 4:
        return <StepMedicalInfo {...props} />;
      case 5:
        return <StepDocuments />;
      case 6:
        return <StepReview />;
      default:
        return null;
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10">
            <CheckCircle2 className="h-10 w-10 text-success" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Application Submitted!
          </h1>
          <p className="mt-3 text-muted-foreground">
            Your application has been received and is being processed.
          </p>
          <div className="mt-6 rounded-xl bg-card p-6 shadow-sm">
            <p className="text-sm text-muted-foreground">Registration Number</p>
            <p className="mt-1 font-mono text-xl font-bold text-foreground">
              {registrationNumber}
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Please save this number for future reference.
            </p>
          </div>
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            A confirmation email has been sent to your email address.
          </div>
          <div className="mt-6 rounded-lg border border-primary/20 bg-primary/10 p-4 text-sm text-foreground">
            <p className="font-medium">What happens next?</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Your application will be reviewed within <strong>2-7 working days</strong></li>
              <li>All updates will be sent to your email address</li>
              <li>You can track your application status anytime</li>
            </ul>
          </div>
          <div className="mt-4">
            <Link
              href="/admission/track"
              className="inline-flex items-center text-sm font-medium text-foreground hover:underline"
            >
              <Search className="mr-1 h-4 w-4" />
              Track Your Application
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted py-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Admission Application
          </h1>
          <p className="mt-2 text-muted-foreground">
            The Benedictine Academy — 2026/2027 Academic Session
          </p>
        </div>

        <div className="mb-2">
          <Progress value={progress} className="h-2" />
        </div>

        <div className="mb-8 flex items-center justify-between">
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.number;
            const isCompleted = currentStep > step.number;
            return (
              <div key={step.number} className="flex flex-col items-center gap-1">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                    isCompleted
                      ? "bg-success text-white"
                      : isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span
                  className={`hidden text-xs font-medium sm:block ${
                    isActive
                      ? "text-foreground"
                      : isCompleted
                      ? "text-success"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="border-border"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>

          {currentStep < 6 && (
            <Button onClick={handleNext} className="bg-primary hover:bg-primary/90">
              Save & Continue
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}

          {currentStep === 6 && (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-success hover:bg-success"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Submit Application
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}