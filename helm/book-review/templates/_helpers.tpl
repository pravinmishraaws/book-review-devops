{{/*
Expand the name of the chart.
*/}}
{{- define "book-review.name" -}}
{{- .Chart.Name }}
{{- end }}

{{/*
Create a default fully qualified name.
*/}}
{{- define "book-review.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Component-specific fullname — used to name per-component resources.
Usage: include "book-review.componentFullname" (dict "Release" .Release "Chart" .Chart "component" "backend")
*/}}
{{- define "book-review.componentFullname" -}}
{{- printf "%s-%s" .Release.Name .component | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "book-review.labels" -}}
app.kubernetes.io/name: {{ include "book-review.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels — takes a component string.
*/}}
{{- define "book-review.selectorLabels" -}}
app.kubernetes.io/name: {{ include "book-review.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: {{ .component }}
app: {{ include "book-review.componentFullname" . }}
{{- end }}
