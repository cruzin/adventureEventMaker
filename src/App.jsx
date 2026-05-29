import { useState, useCallback } from 'react'
import {
  Container,
  Row,
  Col,
  Button,
  Input,
  FormGroup,
  Label,
  Alert,
  Card,
  CardBody,
  CardHeader,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
} from 'reactstrap'
import NodeGraph from './NodeGraph'
import 'bootstrap/dist/css/bootstrap.min.css'
import './App.css'

const SAMPLE_JSON = JSON.stringify(
  {
    nodes: [
      { id: '1', label: 'Start' },
      { id: '2', label: 'Find Sword' },
      { id: '3', label: 'Meet Wizard' },
      { id: '4', label: 'Enter Dungeon' },
      { id: '5', label: 'Boss Fight' },
      { id: '6', label: 'Victory' },
    ],
    edges: [
      { source: '1', target: '2' },
      { source: '1', target: '3' },
      { source: '2', target: '4' },
      { source: '3', target: '4' },
      { source: '4', target: '5' },
      { source: '5', target: '6' },
    ],
  },
  null,
  2
)

function autoLayout(nodes, edges) {
  const outEdges = {}
  const inDegree = {}

  nodes.forEach((n) => {
    outEdges[n.id] = []
    inDegree[n.id] = 0
  })

  edges.forEach((e) => {
    if (!outEdges[e.source]) outEdges[e.source] = []
    outEdges[e.source].push(e.target)
    inDegree[e.target] = (inDegree[e.target] || 0) + 1
  })

  const roots = nodes.filter((n) => !inDegree[n.id]).map((n) => n.id)
  if (roots.length === 0 && nodes.length > 0) roots.push(nodes[0].id)

  const levels = {}
  const queue = [...roots]
  roots.forEach((r) => (levels[r] = 0))

  while (queue.length > 0) {
    const nodeId = queue.shift()
    const children = outEdges[nodeId] || []
    children.forEach((child) => {
      if (levels[child] === undefined || levels[child] < levels[nodeId] + 1) {
        levels[child] = levels[nodeId] + 1
        queue.push(child)
      }
    })
  }

  const nodesByLevel = {}
  nodes.forEach((node) => {
    const level = levels[node.id] !== undefined ? levels[node.id] : 0
    if (!nodesByLevel[level]) nodesByLevel[level] = []
    nodesByLevel[level].push(node.id)
  })

  return nodes.map((node) => {
    if (node.position) return node
    const level = levels[node.id] !== undefined ? levels[node.id] : 0
    const nodesInLevel = nodesByLevel[level]
    const posInLevel = nodesInLevel.indexOf(node.id)
    const totalInLevel = nodesInLevel.length
    return {
      ...node,
      position: {
        x: level * 220,
        y: posInLevel * 120 - ((totalInLevel - 1) * 120) / 2,
      },
    }
  })
}

function parseGraphData(jsonStr) {
  const data = JSON.parse(jsonStr)

  const rawNodes = data.nodes || []
  const rawEdges = data.edges || []

  const nodes = rawNodes.map((node) => ({
    id: String(node.id),
    data: { label: node.label || String(node.id) },
    position: node.position || null,
  }))

  const edges = rawEdges.map((edge, index) => ({
    id: edge.id || `e-${index}`,
    source: String(edge.source),
    target: String(edge.target),
    label: edge.label,
    animated: edge.animated || false,
  }))

  const layoutedNodes = autoLayout(nodes, edges)
  return { nodes: layoutedNodes, edges }
}

function App() {
  const [activeTab, setActiveTab] = useState('paste')
  const [jsonText, setJsonText] = useState('')
  const [graphData, setGraphData] = useState(null)
  const [graphKey, setGraphKey] = useState(0)
  const [error, setError] = useState(null)

  const loadGraph = useCallback((text) => {
    try {
      const parsed = parseGraphData(text)
      setGraphData(parsed)
      setGraphKey((k) => k + 1)
      setError(null)
    } catch (e) {
      setError(`Invalid JSON: ${e.message}`)
    }
  }, [])

  const handleLoad = useCallback(() => {
    loadGraph(jsonText)
  }, [jsonText, loadGraph])

  const handleFileUpload = useCallback(
    (e) => {
      const file = e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (evt) => {
        const text = evt.target.result
        setJsonText(text)
        loadGraph(text)
      }
      reader.readAsText(file)
    },
    [loadGraph]
  )

  const handleLoadSample = useCallback(() => {
    setJsonText(SAMPLE_JSON)
    loadGraph(SAMPLE_JSON)
  }, [loadGraph])

  return (
    <Container fluid className="app-container">
      <Row className="mb-3">
        <Col>
          <h1 className="app-title">Adventure Event Maker</h1>
          <p className="text-muted">Visualize your event graph from JSON</p>
        </Col>
      </Row>

      <Row className="flex-grow-1">
        <Col md={4} className="sidebar mb-3">
          <Card>
            <CardHeader>
              <Nav tabs>
                <NavItem>
                  <NavLink
                    active={activeTab === 'paste'}
                    onClick={() => setActiveTab('paste')}
                  >
                    Paste JSON
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    active={activeTab === 'upload'}
                    onClick={() => setActiveTab('upload')}
                  >
                    Upload File
                  </NavLink>
                </NavItem>
              </Nav>
            </CardHeader>
            <CardBody>
              <TabContent activeTab={activeTab}>
                <TabPane tabId="paste">
                  <FormGroup>
                    <Label for="jsonInput">Paste your graph JSON</Label>
                    <Input
                      type="textarea"
                      id="jsonInput"
                      rows={12}
                      value={jsonText}
                      onChange={(e) => setJsonText(e.target.value)}
                      placeholder={SAMPLE_JSON}
                      className="json-textarea font-monospace"
                    />
                  </FormGroup>
                  <Button color="primary" onClick={handleLoad} className="me-2">
                    Load Graph
                  </Button>
                  <Button color="secondary" outline onClick={handleLoadSample}>
                    Load Sample
                  </Button>
                </TabPane>
                <TabPane tabId="upload">
                  <FormGroup>
                    <Label for="fileInput">Upload a JSON file</Label>
                    <Input
                      type="file"
                      id="fileInput"
                      accept=".json"
                      onChange={handleFileUpload}
                    />
                  </FormGroup>
                  <Button
                    color="secondary"
                    outline
                    onClick={handleLoadSample}
                    className="mt-2"
                  >
                    Load Sample
                  </Button>
                </TabPane>
              </TabContent>

              {error && (
                <Alert color="danger" className="mt-3 mb-0">
                  {error}
                </Alert>
              )}
            </CardBody>
          </Card>

          {graphData && (
            <Card className="mt-3">
              <CardHeader>Graph Info</CardHeader>
              <CardBody>
                <p className="mb-1">
                  <strong>Nodes:</strong> {graphData.nodes.length}
                </p>
                <p className="mb-0">
                  <strong>Edges:</strong> {graphData.edges.length}
                </p>
              </CardBody>
            </Card>
          )}

          <Card className="mt-3">
            <CardHeader>JSON Format</CardHeader>
            <CardBody>
              <p className="small text-muted mb-2">
                Nodes and edges. Positions are optional — they are auto-calculated.
              </p>
              <pre className="small bg-light p-2 rounded mb-0" style={{ fontSize: '11px' }}>
                {`{
  "nodes": [
    { "id": "1", "label": "Start" },
    { "id": "2", "label": "Event" }
  ],
  "edges": [
    { "source": "1", "target": "2" }
  ]
}`}
              </pre>
            </CardBody>
          </Card>
        </Col>

        <Col md={8} className="graph-panel mb-3">
          <Card className="h-100">
            <CardHeader>Node Graph</CardHeader>
            <CardBody className="p-0 graph-body">
              {graphData ? (
                <NodeGraph
                  key={graphKey}
                  nodes={graphData.nodes}
                  edges={graphData.edges}
                />
              ) : (
                <div className="graph-placeholder">
                  <div className="text-center">
                    <p className="mb-2">No graph loaded yet.</p>
                    <p className="text-muted small">
                      Paste JSON or upload a file, then click{' '}
                      <strong>Load Graph</strong>.
                    </p>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}

export default App

