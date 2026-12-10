"use client";

import { motion } from "framer-motion";
import { classGroups, generalRequirements, requiredDocuments } from "../_data";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, FileText, Clock } from "lucide-react";

export default function AdmissionRequirements() {
  return (
    <section className="bg-muted py-20">
      <div className="content-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Admission Requirements
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Requirements vary by class level. Select a class to see
            specific requirements.
          </p>
        </motion.div>

        <div className="mt-12">
          <Tabs defaultValue={classGroups[0].title} className="w-full">
            <TabsList className="mx-auto mb-8 flex h-auto w-fit flex-wrap justify-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-xs">
              {classGroups.map((group) => (
                <TabsTrigger key={group.title} value={group.title}>
                  {group.title}
                </TabsTrigger>
              ))}
            </TabsList>

            {classGroups.map((group) => (
              <TabsContent key={group.title} value={group.title}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="grid gap-8 lg:grid-cols-2"
                >
                  {/* Class Info */}
                  <Card>
                    <CardContent className="p-6">
                      <div className="mb-4 flex items-center gap-3">
                        <Badge variant="default">
                          {group.title}
                        </Badge>
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {group.ageRange}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-foreground">
                        Available Classes
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {group.levels.map((level) => (
                          <Badge
                            key={level}
                            variant="secondary"
                          >
                            {level}
                          </Badge>
                        ))}
                      </div>

                      <h3 className="mt-6 text-lg font-semibold text-foreground">
                        Specific Requirements
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {group.requirements.map((req, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm text-muted-foreground"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                            {req}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  {/* General Requirements */}
                  <div className="space-y-6">
                    <Card>
                      <CardContent className="p-6">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                          <FileText className="h-5 w-5 text-primary" />
                          General Requirements
                        </h3>
                        <ul className="mt-3 space-y-2">
                          {generalRequirements.map((req, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-sm text-muted-foreground"
                            >
                              <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                              {req}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-6">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                          <FileText className="h-5 w-5 text-primary" />
                          Required Documents
                        </h3>
                        <ul className="mt-3 space-y-2">
                          {requiredDocuments.map((doc, i) => (
                            <li
                              key={i}
                              className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm"
                            >
                              <span className="text-foreground/80">
                                {doc.name}
                              </span>
                              <Badge variant="secondary">
                                {doc.formats}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>
                </motion.div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </section>
  );
}