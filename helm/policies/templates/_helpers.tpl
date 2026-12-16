{{/* Every policy looks at new and changed pods in one namespace */}}
{{- define "policies.match" -}}
matchConstraints:
  resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
matchConditions:
  - name: our-namespace
    expression: object.metadata.namespace == "{{ .Values.namespace }}"
{{- end }}
