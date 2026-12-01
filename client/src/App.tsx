import NotFound from "@/pages/NotFound";
import { Route, Switch, Router as WouterRouter } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";

function AppRouter({ ssrPath }: { ssrPath?: string }) {
  return (
    <WouterRouter base="/" ssrPath={ssrPath}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </WouterRouter>
  );
}

/** `ssrPath` is only passed when prerendering the static HTML at build time. */
function App({ ssrPath }: { ssrPath?: string }) {
  return (
    <ErrorBoundary>
      <AppRouter ssrPath={ssrPath} />
    </ErrorBoundary>
  );
}

export default App;
