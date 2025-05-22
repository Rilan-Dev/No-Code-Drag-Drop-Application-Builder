"use client"

import { useEditor } from "./editor-provider"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2, ArrowRight, Database, RefreshCw, Save, Play, FormInput } from "lucide-react"

export function WorkflowEditor() {
  const { components, selectedComponentId } = useEditor()
  const [activeTab, setActiveTab] = useState("workflows")

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-2 border-b">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList>
            <TabsTrigger value="workflows">Workflows</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="state">State</TabsTrigger>
          </TabsList>
          <TabsContent value="workflows" className="m-0 p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Workflows</h3>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Workflow
                </Button>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Form Submission</CardTitle>
                  <CardDescription>Handle form submission and data validation</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 p-3 border rounded-md bg-muted/50">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                            <FormInput className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">Form Submit</div>
                            <div className="text-xs text-muted-foreground">Trigger</div>
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1 p-3 border rounded-md bg-muted/50">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                            <RefreshCw className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">Validate</div>
                            <div className="text-xs text-muted-foreground">Logic</div>
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1 p-3 border rounded-md bg-muted/50">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                            <Database className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">Save Data</div>
                            <div className="text-xs text-muted-foreground">Action</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button variant="outline" size="sm">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                  <Button size="sm">
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="events" className="m-0 p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Events</h3>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Event
                </Button>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Button Click</CardTitle>
                  <CardDescription>Handle button click event</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Component</Label>
                        <Select defaultValue="button-1">
                          <SelectTrigger>
                            <SelectValue placeholder="Select component" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="button-1">Submit Button</SelectItem>
                            <SelectItem value="button-2">Cancel Button</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Event Type</Label>
                        <Select defaultValue="click">
                          <SelectTrigger>
                            <SelectValue placeholder="Select event" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="click">Click</SelectItem>
                            <SelectItem value="hover">Hover</SelectItem>
                            <SelectItem value="focus">Focus</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Action</Label>
                      <Select defaultValue="workflow-1">
                        <SelectTrigger>
                          <SelectValue placeholder="Select action" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="workflow-1">Run Form Submission Workflow</SelectItem>
                          <SelectItem value="navigate">Navigate to Page</SelectItem>
                          <SelectItem value="toggle">Toggle State</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button variant="outline" size="sm">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                  <Button size="sm">
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="state" className="m-0 p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">State Variables</h3>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New State
                </Button>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Form Data</CardTitle>
                  <CardDescription>State for form inputs</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Name</Label>
                        <Input value="formData" />
                      </div>
                      <div>
                        <Label>Type</Label>
                        <Select defaultValue="object">
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="string">String</SelectItem>
                            <SelectItem value="number">Number</SelectItem>
                            <SelectItem value="boolean">Boolean</SelectItem>
                            <SelectItem value="object">Object</SelectItem>
                            <SelectItem value="array">Array</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Initial Value</Label>
                      <Input value='{ "name": "", "email": "", "message": "" }' />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button variant="outline" size="sm">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                  <Button size="sm">
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
        <Button size="sm" className="ml-2">
          <Play className="h-4 w-4 mr-2" />
          Test
        </Button>
      </div>

      <ScrollArea className="flex-1">{/* Content is now inside the TabsContent components above */}</ScrollArea>
    </div>
  )
}
